// hooks/MealsContext.jsx
import React, { createContext, useContext, useEffect, useState } from "react";
import {
  initDb,
  getMealsByDate,
  getSummaryForDate,
  addMealForDate,
  getTargets,
  saveCalorieSettings as saveCalorieSettingsDb,
  deleteMealById,
  updateMealFactor,
} from "../constants/database";
import { aiParse } from "../constants/api";

const MealsContext = createContext(null);

const formatForDb = (date) => date.toISOString().slice(0, 10);

export const MealsProvider = ({ children }) => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [meals, setMeals] = useState([]);
  const [summary, setSummary] = useState({ protein: 0, fat: 0, carb: 0, kcal: 0 });

  // targets
  const [calorieTarget, setCalorieTarget] = useState(2000);
  const [macroTargets, setMacroTargets] = useState({
    protein: 152,
    fat: 70,
    carb: 386,
  });

  const loadForDate = async (dateObj) => {
    const dateStr = formatForDb(dateObj);
    const [mealsRows, sum] = await Promise.all([
      getMealsByDate(dateStr),
      getSummaryForDate(dateStr),
    ]);
    setMeals(mealsRows);
    setSummary(sum);
  };

  useEffect(() => {
    (async () => {
      await initDb();

      const t = await getTargets();
      setCalorieTarget(t.dailyCalories);
      setMacroTargets({
        protein: t.proteinTarget,
        fat: t.fatTarget,
        carb: t.carbTarget,
      });

      await loadForDate(selectedDate);
    })().catch((e) => console.log("Ошибка initDb:", e));
  }, []);

  const changeDate = (days) => {
    setSelectedDate((prev) => {
      const d = new Date(prev);
      d.setDate(d.getDate() + days);
      loadForDate(d);
      return d;
    });
  };

  const addMeal = async (meal) => {
    const dateStr = formatForDb(selectedDate);
    const w = Number(meal.weight) || 0;

    // если base_weight не передали — считаем базой текущий вес
    const bw = Number(meal.base_weight ?? w) || 0;
    const f = Number(meal.factor ?? 1) || 1;

    await addMealForDate(dateStr, {
      ...meal,
      weight: w,
      base_weight: bw,
      factor: f,
    });

    await loadForDate(selectedDate);
  };

  // ✅ AI: сохраняем название на РУССКОМ как raw из ответа
  const addMealFromAi = async (text) => {
    const t = (text || "").trim();
    if (!t) return;

    const data = await aiParse(t);

    const dateStr = formatForDb(selectedDate);

    // быстрее: без лишних loadForDate на каждом insert
    for (const it of data.items || []) {
      const grams = Number(it?.portion?.grams) || 0;
      if (grams <= 0) continue;

      const per100 = it?.per100g || {};
      const rawRu = it?.raw || "AI";

      await addMealForDate(dateStr, {
        name: rawRu,                    // <- ВАЖНО: русское, как ввёл юзер
        matched_name: it?.chosen?.name, // можно хранить, но НЕ показывать
        protein100: Number(per100.p) || 0,
        fat100: Number(per100.f) || 0,
        carb100: Number(per100.c) || 0,
        kcal100: Number(per100.kcal) || 0,
        base_weight: grams,
        factor: 1,
        weight: grams,
      });
    }

    await loadForDate(selectedDate);
  };

  const removeMeal = async (mealId) => {
    await deleteMealById(mealId);
    await loadForDate(selectedDate);
  };

  const setMealFactor = async (mealId, newFactor) => {
    await updateMealFactor(mealId, newFactor);
    await loadForDate(selectedDate);
  };

  const saveCalorieSettings = async (settings) => {
    await saveCalorieSettingsDb(settings);

    setCalorieTarget(settings.dailyCalories);
    setMacroTargets({
      protein: settings.proteinTarget,
      fat: settings.fatTarget,
      carb: settings.carbTarget,
    });
  };

  return (
    <MealsContext.Provider
      value={{
        selectedDate,
        changeDate,
        meals,
        summary,

        addMeal,
        addMealFromAi,
        removeMeal,
        setMealFactor,

        calorieTarget,
        macroTargets,
        saveCalorieSettings,
      }}
    >
      {children}
    </MealsContext.Provider>
  );
};

export const useMeals = () => useContext(MealsContext);
