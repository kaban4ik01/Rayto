// app/details.jsx
import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMeals } from "../hooks/MealsContext";

const ACCENT = "#7B5CFF";
const BG = "#050509";
const CARD_BG = "#15141E";
const TEXT_PRIMARY = "#FFFFFF";
const TEXT_SECONDARY = "#9FA3B8";

const formatDateParts = (date) => {
  const dateStr = date.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" });
  const weekday = date.toLocaleDateString("ru-RU", { weekday: "long" });
  return { dateStr, weekday };
};

const FACTOR_STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

const snapFactor = (v) => {
  let best = FACTOR_STEPS[0];
  let bestDiff = Math.abs(v - best);
  for (const s of FACTOR_STEPS) {
    const d = Math.abs(v - s);
    if (d < bestDiff) {
      best = s;
      bestDiff = d;
    }
  }
  return best;
};

export default function DetailsScreen() {
  const { meals, selectedDate, removeMeal, setMealFactor } = useMeals();
  const { dateStr, weekday } = formatDateParts(selectedDate);

  const onDelete = (id) => {
    Alert.alert("Удалить запись?", "Действие нельзя отменить.", [
      { text: "Отмена", style: "cancel" },
      { text: "Удалить", style: "destructive", onPress: () => removeMeal(id) },
    ]);
  };

  const changeFactor = async (meal, dir) => {
    const current = snapFactor(Number(meal.factor) || 1);
    const idx = FACTOR_STEPS.indexOf(current);
    const nextIdx = Math.max(0, Math.min(FACTOR_STEPS.length - 1, idx + dir));
    await setMealFactor(meal.id, FACTOR_STEPS[nextIdx]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.container}>
        <Text style={styles.dateTitle}>{dateStr}</Text>
        <Text style={styles.dateSubtitle}>{weekday}</Text>

        <ScrollView style={styles.scroll}>
          {meals.length === 0 && (
            <Text style={styles.emptyText}>В этот день пока нет записей.</Text>
          )}

          {meals.map((meal) => {
            const protein = (meal.protein100 * meal.weight) / 100;
            const fat = (meal.fat100 * meal.weight) / 100;
            const carb = (meal.carb100 * meal.weight) / 100;
            const kcal = (meal.kcal100 * meal.weight) / 100;

            const factor = snapFactor(Number(meal.factor) || 1);

            return (
              <View key={meal.id} style={styles.card}>
                {/* Заголовок */}
                <View style={styles.cardTop}>
                  <Text style={styles.mealName} numberOfLines={2}>
                    {meal.name}
                  </Text>
                  <Text style={styles.mealKcal}>{kcal.toFixed(0)} ккал</Text>
                </View>

                {/* ✅ 1-я строка: нутриенты + вес */}
                <View style={styles.chipsRow}>
                  <View style={styles.chip}>
                    <Text style={styles.chipLabel}>Белки</Text>
                    <Text style={styles.chipValue}>{protein.toFixed(1)} г</Text>
                  </View>
                  <View style={styles.chip}>
                    <Text style={styles.chipLabel}>Жиры</Text>
                    <Text style={styles.chipValue}>{fat.toFixed(1)} г</Text>
                  </View>
                  <View style={styles.chip}>
                    <Text style={styles.chipLabel}>Углеводы</Text>
                    <Text style={styles.chipValue}>{carb.toFixed(1)} г</Text>
                  </View>
                  <View style={styles.chip}>
                    <Text style={styles.chipLabel}>Вес</Text>
                    <Text style={styles.chipValue}>{Math.round(meal.weight)} г</Text>
                  </View>
                </View>

                {/* ✅ 2-я строка: корзина + коэф */}
                <View style={styles.controlsRow}>
                  <TouchableOpacity onPress={() => onDelete(meal.id)} style={styles.trashBtn}>
                    <Text style={styles.trashIcon}>🗑</Text>
                    <Text style={styles.trashText}>Удалить</Text>
                  </TouchableOpacity>

                  <View style={styles.factorControls}>
                    <TouchableOpacity style={styles.factorBtn} onPress={() => changeFactor(meal, -1)}>
                      <Text style={styles.factorBtnText}>−</Text>
                    </TouchableOpacity>

                    <View style={styles.factorPill}>
                      <Text style={styles.factorLabel}>Коэф.</Text>
                      <Text style={styles.factorValue}>
                        {factor.toFixed(2).replace(/\.00$/, "")}
                      </Text>
                    </View>

                    <TouchableOpacity style={styles.factorBtn} onPress={() => changeFactor(meal, +1)}>
                      <Text style={styles.factorBtnText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: BG },
  container: { flex: 1, backgroundColor: BG, paddingHorizontal: 16, paddingBottom: 16, paddingTop: 12 },
  dateTitle: { color: TEXT_PRIMARY, fontSize: 22, fontWeight: "700" },
  dateSubtitle: { color: TEXT_SECONDARY, fontSize: 14, marginBottom: 12, textTransform: "capitalize" },
  scroll: { flex: 1 },
  emptyText: { color: TEXT_SECONDARY, textAlign: "center", marginTop: 24 },

  card: { backgroundColor: CARD_BG, borderRadius: 16, padding: 14, marginBottom: 10 },

  cardTop: { flexDirection: "row", alignItems: "flex-start", marginBottom: 10 },
  mealName: { color: TEXT_PRIMARY, fontSize: 16, fontWeight: "600", flex: 1, paddingRight: 8 },
  mealKcal: { color: ACCENT, fontSize: 14, fontWeight: "600" },

  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 10, backgroundColor: "#1E2230" },
  chipLabel: { color: TEXT_SECONDARY, fontSize: 11 },
  chipValue: { color: TEXT_PRIMARY, fontSize: 13, fontWeight: "500" },

  controlsRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },

  trashBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: "#1E2230",
  },
  trashIcon: { fontSize: 16 },
  trashText: { color: TEXT_SECONDARY, fontSize: 12 },

  factorControls: { flexDirection: "row", alignItems: "center", gap: 10 },

  factorBtn: { width: 34, height: 34, borderRadius: 12, backgroundColor: "#1E2230", alignItems: "center", justifyContent: "center" },
  factorBtnText: { color: TEXT_PRIMARY, fontSize: 18, fontWeight: "700" },

  factorPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, backgroundColor: "#1E2230", alignItems: "center" },
  factorLabel: { color: TEXT_SECONDARY, fontSize: 11 },
  factorValue: { color: TEXT_PRIMARY, fontSize: 14, fontWeight: "600", marginTop: 1 },
});
