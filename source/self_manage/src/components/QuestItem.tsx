import { AppIcon } from "@/components/AppIcon";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AppColors, radii } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";

export function QuestItem({ text, completed, onChange }: { text: string; completed: boolean; onChange: (completed: boolean) => void }) {
  const { colors } = useAppData();
  const styles = createStyles(colors);
  return (
    <Pressable onPress={() => onChange(!completed)} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={[styles.check, completed && styles.checkDone]}>
        {completed ? <AppIcon name="checkmark" size={18} color={colors.white} /> : null}
      </View>
      <Text style={[styles.text, completed && styles.textDone]}>{text}</Text>
    </Pressable>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  row: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  pressed: {
    opacity: 0.75
  },
  check: {
    alignItems: "center",
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 2,
    height: 26,
    justifyContent: "center",
    width: 26
  },
  checkDone: {
    backgroundColor: colors.accent,
    borderColor: colors.accent
  },
  text: {
    color: colors.text,
    flex: 1,
    fontSize: 15,
    fontWeight: "700"
  },
  textDone: {
    color: colors.textMuted,
    textDecorationLine: "line-through"
  }
});
