import { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AppColors, radii } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";

export function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  const { colors } = useAppData();
  const styles = createStyles(colors);
  return (
    <View style={styles.empty}>
      <Text style={styles.text}>{message}</Text>
      {action}
    </View>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  empty: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    gap: 12,
    padding: 18
  },
  text: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center"
  }
});
