import { View, Text, StyleSheet } from "react-native";

export default function MealItem({ meal }) {
  return (
    <View style={styles.box}>
      <Text style={styles.name}>{meal.name}</Text>
      <Text>Ккал: {Math.round(meal.calories)}</Text>
      <Text>Б: {meal.protein.toFixed(1)}</Text>
      <Text>Ж: {meal.fat.toFixed(1)}</Text>
      <Text>У: {meal.carbs.toFixed(1)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: "#e8e8e8",
    padding: 15,
    borderRadius: 12,
    marginTop: 15,
  },
  name: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 5,
  },
});
