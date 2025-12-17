// app/calories.jsx
import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMeals } from "../hooks/MealsContext";

const ACCENT = "#7B5CFF";
const BG = "#050509";
const CARD_BG = "#15141E";
const TEXT_PRIMARY = "#FFFFFF";
const TEXT_SECONDARY = "#9FA3B8";

const ACTIVITY = [
  { key: "sedentary", label: "Низкая (сидячий)", factor: 1.2 },
  { key: "light", label: "Лёгкая (1-3 трен/нед)", factor: 1.375 },
  { key: "moderate", label: "Средняя (3-5 трен/нед)", factor: 1.55 },
  { key: "high", label: "Высокая (6-7 трен/нед)", factor: 1.725 },
  { key: "veryhigh", label: "Очень высокая (физ.работа)", factor: 1.9 },
];

const GOALS = [
  { key: "cut", label: "Сбросить вес", kcalMult: 0.85, proteinPerKg: 1.8 },
  { key: "maintain", label: "Сохранить", kcalMult: 1.0, proteinPerKg: 1.6 },
  { key: "gain", label: "Набрать", kcalMult: 1.1, proteinPerKg: 1.6 },
];

// Миффлин–Сан Жеор (BMR)
function mifflin({ gender, weightKg, heightCm, age }) {
  const w = weightKg;
  const h = heightCm;
  const a = age;
  // мужчина: +5, женщина: -161
  const s = gender === "male" ? 5 : -161;
  return 10 * w + 6.25 * h - 5 * a + s;
}

function round1(x) {
  return Math.round(x * 10) / 10;
}

export default function CaloriesScreen() {
  const { saveCalorieSettings } = useMeals();

  const [gender, setGender] = useState("male"); // male/female
  const [age, setAge] = useState("22");
  const [weight, setWeight] = useState("70");
  const [height, setHeight] = useState("175");
  const [activityKey, setActivityKey] = useState("moderate");
  const [goalKey, setGoalKey] = useState("maintain");

  const activity = ACTIVITY.find((x) => x.key === activityKey) || ACTIVITY[2];
  const goal = GOALS.find((x) => x.key === goalKey) || GOALS[1];

  const computed = useMemo(() => {
    const a = Number(age) || 0;
    const w = Number(weight) || 0;
    const h = Number(height) || 0;

    if (a <= 0 || w <= 0 || h <= 0) return null;

    const bmr = mifflin({ gender, weightKg: w, heightCm: h, age: a });
    const tdee = bmr * activity.factor;
    const dailyCalories = Math.round(tdee * goal.kcalMult);

    // Макросы:
    // 1) Белок: max( proteinPerKg*weight , 25% калорий )
    const proteinMinG = goal.proteinPerKg * w;
    const proteinByKcalG = (dailyCalories * 0.25) / 4;
    const proteinTarget = Math.round(Math.max(proteinMinG, proteinByKcalG));

    // 2) Жиры: 25% калорий
    const fatTarget = Math.round((dailyCalories * 0.25) / 9);

    // 3) Углеводы: остаток
    const carbsKcal = dailyCalories - proteinTarget * 4 - fatTarget * 9;
    const carbTarget = Math.max(0, Math.round(carbsKcal / 4));

    return {
      dailyCalories,
      proteinTarget,
      fatTarget,
      carbTarget,
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
    };
  }, [gender, age, weight, height, activityKey, goalKey]);

  const onSave = async () => {
    if (!computed) {
      Alert.alert("Ошибка", "Заполните возраст, рост и вес корректно.");
      return;
    }

    await saveCalorieSettings({
      gender,
      age: Number(age),
      weight: Number(weight),
      height: Number(height),
      goal: goalKey,
      dailyCalories: computed.dailyCalories,
      proteinTarget: computed.proteinTarget,
      fatTarget: computed.fatTarget,
      carbTarget: computed.carbTarget,
    });

    Alert.alert("Сохранено", "Норма калорий и БЖУ обновлена.");
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.container}>
        <Text style={styles.title}>Норма на день</Text>
        <Text style={styles.sub}>Миффлин–Сан Жеор + активность + цель</Text>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 16 }}>
          <View style={styles.card}>
            <Text style={styles.label}>Пол</Text>
            <View style={styles.row}>
              <TouchableOpacity onPress={() => setGender("male")} style={[styles.pill, gender === "male" && styles.pillActive]}>
                <Text style={[styles.pillText, gender === "male" && styles.pillTextActive]}>М</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setGender("female")} style={[styles.pill, gender === "female" && styles.pillActive]}>
                <Text style={[styles.pillText, gender === "female" && styles.pillTextActive]}>Ж</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.row3}>
              <View style={styles.block}>
                <Text style={styles.label}>Возраст</Text>
                <TextInput style={styles.input} keyboardType="numeric" value={age} onChangeText={setAge} placeholder="лет" placeholderTextColor={TEXT_SECONDARY} />
              </View>
              <View style={styles.block}>
                <Text style={styles.label}>Вес</Text>
                <TextInput style={styles.input} keyboardType="numeric" value={weight} onChangeText={setWeight} placeholder="кг" placeholderTextColor={TEXT_SECONDARY} />
              </View>
              <View style={styles.block}>
                <Text style={styles.label}>Рост</Text>
                <TextInput style={styles.input} keyboardType="numeric" value={height} onChangeText={setHeight} placeholder="см" placeholderTextColor={TEXT_SECONDARY} />
              </View>
            </View>

            <Text style={styles.label}>Активность</Text>
            <View style={{ gap: 8 }}>
              {ACTIVITY.map((a) => (
                <TouchableOpacity key={a.key} onPress={() => setActivityKey(a.key)} style={[styles.choice, activityKey === a.key && styles.choiceActive]}>
                  <Text style={[styles.choiceText, activityKey === a.key && styles.choiceTextActive]}>{a.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.label, { marginTop: 10 }]}>Цель</Text>
            <View style={{ gap: 8 }}>
              {GOALS.map((g) => (
                <TouchableOpacity key={g.key} onPress={() => setGoalKey(g.key)} style={[styles.choice, goalKey === g.key && styles.choiceActive]}>
                  <Text style={[styles.choiceText, goalKey === g.key && styles.choiceTextActive]}>{g.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Результат</Text>

            {!computed ? (
              <Text style={styles.sub}>Заполните данные выше.</Text>
            ) : (
              <>
                <View style={styles.kpiRow}>
                  <View style={styles.kpi}>
                    <Text style={styles.kpiLabel}>Ккал</Text>
                    <Text style={styles.kpiValue}>{computed.dailyCalories}</Text>
                  </View>
                  <View style={styles.kpi}>
                    <Text style={styles.kpiLabel}>Б</Text>
                    <Text style={styles.kpiValue}>{computed.proteinTarget} г</Text>
                  </View>
                  <View style={styles.kpi}>
                    <Text style={styles.kpiLabel}>Ж</Text>
                    <Text style={styles.kpiValue}>{computed.fatTarget} г</Text>
                  </View>
                  <View style={styles.kpi}>
                    <Text style={styles.kpiLabel}>У</Text>
                    <Text style={styles.kpiValue}>{computed.carbTarget} г</Text>
                  </View>
                </View>

                <Text style={styles.sub}>
                  BMR: {computed.bmr} • TDEE: {computed.tdee}
                </Text>
              </>
            )}

            <TouchableOpacity style={styles.saveBtn} onPress={onSave}>
              <Text style={styles.saveText}>Сохранить</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: BG },
  container: { flex: 1, backgroundColor: BG, paddingHorizontal: 16, paddingTop: 12 },
  title: { color: TEXT_PRIMARY, fontSize: 22, fontWeight: "700" },
  sub: { color: TEXT_SECONDARY, marginTop: 4, marginBottom: 12 },

  card: { backgroundColor: CARD_BG, borderRadius: 16, padding: 14, marginBottom: 10 },

  label: { color: TEXT_SECONDARY, fontSize: 13, marginBottom: 6 },
  row: { flexDirection: "row", gap: 10, marginBottom: 10 },
  row3: { flexDirection: "row", gap: 10, marginBottom: 10 },

  pill: { flex: 1, backgroundColor: "#1E2230", borderRadius: 999, paddingVertical: 10, alignItems: "center" },
  pillActive: { backgroundColor: ACCENT },
  pillText: { color: TEXT_PRIMARY, fontWeight: "600" },
  pillTextActive: { color: "#fff" },

  block: { flex: 1 },
  input: { backgroundColor: "#1E2230", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, color: TEXT_PRIMARY },

  choice: { backgroundColor: "#1E2230", borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12 },
  choiceActive: { backgroundColor: ACCENT },
  choiceText: { color: TEXT_PRIMARY },
  choiceTextActive: { color: "#fff", fontWeight: "600" },

  kpiRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  kpi: { backgroundColor: "#1E2230", borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, minWidth: 84 },
  kpiLabel: { color: TEXT_SECONDARY, fontSize: 12 },
  kpiValue: { color: TEXT_PRIMARY, fontSize: 16, fontWeight: "700", marginTop: 2 },

  saveBtn: { marginTop: 12, backgroundColor: ACCENT, borderRadius: 999, paddingVertical: 14, alignItems: "center" },
  saveText: { color: "#fff", fontWeight: "700" },
});
