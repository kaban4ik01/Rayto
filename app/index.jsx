// app/index.jsx
import React, { useState } from "react";
import {
  View, Text, TouchableOpacity, TextInput, Image, ScrollView, StyleSheet, Alert, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMeals } from "../hooks/MealsContext";

const ACCENT = "#7B5CFF";
const BG = "#050509";
const CARD_BG = "#15141E";
const TEXT_PRIMARY = "#FFFFFF";
const TEXT_SECONDARY = "#9FA3B8";

export default function App() {
  const { selectedDate, changeDate, summary, addMeal, addMealFromAi, calorieTarget, macroTargets } = useMeals();

  const [isAiVisible, setIsAiVisible] = useState(false);
  const [aiText, setAiText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const [isManualVisible, setIsManualVisible] = useState(false);
  const [name, setName] = useState("");
  const [protein100, setProtein100] = useState("");
  const [fat100, setFat100] = useState("");
  const [carb100, setCarb100] = useState("");
  const [kcal100, setKcal100] = useState("");
  const [weight, setWeight] = useState("");

  const caloriesMax = calorieTarget || 2000;

  // ✅ БЖУ цели из настроек
  const proteinMax = Number(macroTargets?.protein) || 152;
  const fatMax = Number(macroTargets?.fat) || 70;
  const carbMax = Number(macroTargets?.carb) || 386;

  const proteinCurrent = summary.protein || 0;
  const fatCurrent = summary.fat || 0;
  const carbCurrent = summary.carb || 0;
  const caloriesCurrent = summary.kcal || 0;

  const proteinPercent = proteinMax > 0 ? Math.min(100, (proteinCurrent / proteinMax) * 100) + "%" : "0%";
  const fatPercent = fatMax > 0 ? Math.min(100, (fatCurrent / fatMax) * 100) + "%" : "0%";
  const carbPercent = carbMax > 0 ? Math.min(100, (carbCurrent / carbMax) * 100) + "%" : "0%";

  const caloriesColor = caloriesCurrent > caloriesMax ? "#FF5A5A" : TEXT_PRIMARY;

  const formatDate = (date) => {
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const daysOfWeek = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
    const dayOfWeek = daysOfWeek[date.getDay()];
    return { day, month, dayOfWeek };
  };

  const { day, month, dayOfWeek } = formatDate(selectedDate);

  const handleManualSubmit = () => {
    if (!name.trim()) return;

    addMeal({
      name: name.trim(),
      protein100: Number(protein100) || 0,
      fat100: Number(fat100) || 0,
      carb100: Number(carb100) || 0,
      kcal100: Number(kcal100) || 0,
      base_weight: Number(weight) || 0,
      factor: 1,
      weight: Number(weight) || 0,
    });

    setName("");
    setProtein100("");
    setFat100("");
    setCarb100("");
    setKcal100("");
    setWeight("");
    setIsManualVisible(false);
  };

  const handleAiSubmit = async () => {
    const t = aiText.trim();
    if (!t) return;

    try {
      setAiLoading(true);
      await addMealFromAi(t);
      setAiText("");
      setIsAiVisible(false);
    } catch (e) {
      Alert.alert("Ошибка AI", e?.message || "Не удалось обработать текст.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.container}>
        <View style={styles.mainCard}>
          <View style={styles.mainCardTop}>
            <View style={styles.caloriesBlock}>
              <Text style={styles.cardLabel}>Сегодня</Text>
              <Text style={[styles.caloriesValue, { color: caloriesColor }]}>{Math.round(caloriesCurrent)}</Text>
              <Text style={styles.caloriesSub}>из {caloriesMax} ккал</Text>
            </View>

            <View style={styles.datePill}>
              <Text style={styles.dateDay}>{day}</Text>
              <Text style={styles.dateMonth}>{month}</Text>
              <Text style={styles.dateWeekday}>{dayOfWeek}</Text>
            </View>
          </View>

          <View style={styles.infoBar}>
            <View style={styles.nutritionRow}>
              <Text style={styles.nutritionLabel}>Б</Text>
              <View style={styles.progressBar}><View style={[styles.progressFillP, { width: proteinPercent }]} /></View>
              <Text style={styles.nutritionValue}>{Math.round(proteinCurrent)}/{Math.round(proteinMax)}</Text>
            </View>

            <View style={styles.nutritionRow}>
              <Text style={styles.nutritionLabel}>Ж</Text>
              <View style={styles.progressBar}><View style={[styles.progressFillF, { width: fatPercent }]} /></View>
              <Text style={styles.nutritionValue}>{Math.round(fatCurrent)}/{Math.round(fatMax)}</Text>
            </View>

            <View style={styles.nutritionRow}>
              <Text style={styles.nutritionLabel}>У</Text>
              <View style={styles.progressBar}><View style={[styles.progressFillC, { width: carbPercent }]} /></View>
              <Text style={styles.nutritionValue}>{Math.round(carbCurrent)}/{Math.round(carbMax)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.dateNavRow}>
          <TouchableOpacity onPress={() => changeDate(-1)}>
            <Image source={require("../assets/leftArrow.png")} style={styles.arrowIcon} />
          </TouchableOpacity>
          <Text style={styles.dateNavText}>Смена дня</Text>
          <TouchableOpacity onPress={() => changeDate(1)}>
            <Image source={require("../assets/rightArrow.png")} style={styles.arrowIcon} />
          </TouchableOpacity>
        </View>

        <View style={styles.bottomActions}>
          <TouchableOpacity style={[styles.actionButton, styles.actionPrimary]} onPress={() => setIsAiVisible(true)}>
            <Text style={styles.actionPrimaryText}>AI ввод</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.actionButton, styles.actionSecondary]} onPress={() => setIsManualVisible(true)}>
            <Text style={styles.actionSecondaryText}>Ручной ввод</Text>
          </TouchableOpacity>
        </View>

        {isAiVisible && (
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <TouchableOpacity style={styles.modalCloseButton} onPress={() => !aiLoading && setIsAiVisible(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>

              <View style={styles.modalHeader}><Text style={styles.modalTitle}>AI ввод</Text></View>
              <Text style={styles.modalHint}>Опишите, что вы съели. Бэкенд сам посчитает БЖУ и вес порций.</Text>

              <TextInput
                style={styles.modalInputMultiline}
                placeholder="Например: овсянка на молоке, банан и кофе без сахара..."
                placeholderTextColor={TEXT_SECONDARY}
                value={aiText}
                onChangeText={setAiText}
                multiline
                editable={!aiLoading}
              />

              <TouchableOpacity style={styles.modalPrimaryButton} onPress={handleAiSubmit} disabled={aiLoading}>
                {aiLoading ? <ActivityIndicator /> : <Text style={styles.actionPrimaryText}>Рассчитать</Text>}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {isManualVisible && (
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <TouchableOpacity style={styles.modalCloseButton} onPress={() => setIsManualVisible(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>

              <View style={styles.modalHeader}><Text style={styles.modalTitle}>Ручной ввод</Text></View>

              <ScrollView style={{ maxHeight: 320 }} contentContainerStyle={{ paddingBottom: 12 }}>
                <Text style={styles.modalLabel}>Название</Text>
                <TextInput style={styles.modalInput} placeholder="Например: Омлет с сыром" placeholderTextColor={TEXT_SECONDARY} value={name} onChangeText={setName} />

                <Text style={styles.modalLabel}>Пищевая ценность на 100 г</Text>
                <View style={styles.inlineInputs}>
                  <View style={styles.inlineInputBlock}>
                    <Text style={styles.inlineInputLabel}>Белки</Text>
                    <TextInput style={styles.modalInput} placeholder="г" placeholderTextColor={TEXT_SECONDARY} keyboardType="numeric" value={protein100} onChangeText={setProtein100} />
                  </View>
                  <View style={styles.inlineInputBlock}>
                    <Text style={styles.inlineInputLabel}>Жиры</Text>
                    <TextInput style={styles.modalInput} placeholder="г" placeholderTextColor={TEXT_SECONDARY} keyboardType="numeric" value={fat100} onChangeText={setFat100} />
                  </View>
                  <View style={styles.inlineInputBlock}>
                    <Text style={styles.inlineInputLabel}>Углев.</Text>
                    <TextInput style={styles.modalInput} placeholder="г" placeholderTextColor={TEXT_SECONDARY} keyboardType="numeric" value={carb100} onChangeText={setCarb100} />
                  </View>
                </View>

                <View style={styles.inlineInputs}>
                  <View style={[styles.inlineInputBlock, { flex: 1 }]}>
                    <Text style={styles.inlineInputLabel}>Калории</Text>
                    <TextInput style={styles.modalInput} placeholder="ккал" placeholderTextColor={TEXT_SECONDARY} keyboardType="numeric" value={kcal100} onChangeText={setKcal100} />
                  </View>

                  <View style={[styles.inlineInputBlock, { flex: 1 }]}>
                    <Text style={styles.inlineInputLabel}>Вес порции</Text>
                    <TextInput style={styles.modalInput} placeholder="г" placeholderTextColor={TEXT_SECONDARY} keyboardType="numeric" value={weight} onChangeText={setWeight} />
                  </View>
                </View>
              </ScrollView>

              <TouchableOpacity style={styles.modalPrimaryButton} onPress={handleManualSubmit}>
                <Text style={styles.actionPrimaryText}>Сохранить</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: BG },
  container: { flex: 1, backgroundColor: BG, paddingHorizontal: 16, paddingBottom: 16, paddingTop: 12 },

  mainCard: { backgroundColor: CARD_BG, borderRadius: 18, padding: 16 },
  mainCardTop: { flexDirection: "row", marginBottom: 16, alignItems: "center" },
  caloriesBlock: { flex: 1 },
  cardLabel: { color: TEXT_SECONDARY, fontSize: 13, marginBottom: 4 },
  caloriesValue: { color: TEXT_PRIMARY, fontSize: 36, fontWeight: "700" },
  caloriesSub: { color: TEXT_SECONDARY, fontSize: 14, marginTop: 2 },

  datePill: { width: 84, paddingVertical: 10, borderRadius: 14, backgroundColor: "#1E2230", alignItems: "center" },
  dateDay: { color: TEXT_PRIMARY, fontSize: 20, fontWeight: "700" },
  dateMonth: { color: TEXT_SECONDARY, fontSize: 13 },
  dateWeekday: { color: TEXT_SECONDARY, fontSize: 12, marginTop: 2 },

  infoBar: { marginTop: 4 },
  nutritionRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  nutritionLabel: { color: TEXT_PRIMARY, fontWeight: "700", width: 24, fontSize: 14 },
  progressBar: { flex: 1, height: 8, backgroundColor: "#222633", borderRadius: 4, marginHorizontal: 8, overflow: "hidden" },
  progressFillP: { height: "100%", backgroundColor: "#FF6B6B", borderRadius: 4 },
  progressFillF: { height: "100%", backgroundColor: "#FFB347", borderRadius: 4 },
  progressFillC: { height: "100%", backgroundColor: "#4CC9F0", borderRadius: 4 },
  nutritionValue: { color: TEXT_SECONDARY, fontSize: 12, width: 80, textAlign: "right" },

  dateNavRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 20, paddingHorizontal: 32 },
  arrowIcon: { width: 28, height: 28, resizeMode: "contain", tintColor: TEXT_PRIMARY },
  dateNavText: { color: TEXT_SECONDARY, fontSize: 13 },

  bottomActions: { flexDirection: "row", marginTop: "auto", gap: 10 },
  actionButton: { flex: 1, borderRadius: 999, paddingVertical: 12, alignItems: "center", justifyContent: "center" },
  actionPrimary: { backgroundColor: ACCENT },
  actionSecondary: { backgroundColor: "#222633" },
  actionPrimaryText: { color: "#FFFFFF", fontSize: 15, fontWeight: "600" },
  actionSecondaryText: { color: TEXT_PRIMARY, fontSize: 15, fontWeight: "500" },

  modalOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center" },
  modalCard: { width: "90%", backgroundColor: CARD_BG, borderRadius: 18, padding: 16 },
  modalHeader: { alignItems: "center", marginBottom: 8 },
  modalTitle: { color: TEXT_PRIMARY, fontSize: 18, fontWeight: "600" },
  modalCloseButton: { position: "absolute", top: 10, right: 10, zIndex: 2 },
  modalClose: { color: TEXT_SECONDARY, fontSize: 20 },
  modalHint: { color: TEXT_SECONDARY, fontSize: 13, marginBottom: 8 },
  modalLabel: { color: TEXT_SECONDARY, fontSize: 13, marginTop: 10, marginBottom: 4 },
  modalInput: { backgroundColor: "#1E2230", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, color: TEXT_PRIMARY, fontSize: 14 },
  modalInputMultiline: { backgroundColor: "#1E2230", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 10, color: TEXT_PRIMARY, fontSize: 14, minHeight: 120, textAlignVertical: "top" },
  inlineInputs: { flexDirection: "row", gap: 8, marginTop: 4 },
  inlineInputBlock: { flex: 1 },
  inlineInputLabel: { color: TEXT_SECONDARY, fontSize: 12, marginBottom: 4 },
  modalPrimaryButton: { borderRadius: 999, paddingVertical: 16, alignItems: "center", justifyContent: "center", backgroundColor: ACCENT, marginTop: 16 },
});
