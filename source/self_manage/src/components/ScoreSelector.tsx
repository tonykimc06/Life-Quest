import { AppIcon } from "@/components/AppIcon";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SCORE_ORDER } from "@/constants/defaults";
import { AppColors, radii } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { EvaluationCategory, ScoreKey } from "@/types/app";

export function ScoreSelector({
  category,
  selected,
  onSelect,
  compact = false
}: {
  category: EvaluationCategory;
  selected: ScoreKey | null;
  onSelect: (score: ScoreKey | null) => void;
  compact?: boolean;
}) {
  const { colors } = useAppData();
  const styles = createStyles(colors);
  const optionColors = {
    green: { border: colors.green, bg: colors.greenBg, label: "Green" },
    orange: { border: colors.orange, bg: colors.orangeBg, label: "Orange" },
    red: { border: colors.red, bg: colors.redBg, label: "Red" }
  };
  return (
    <View style={styles.row}>
      {SCORE_ORDER.map((key) => {
        const option = category.options[key];
        const palette = optionColors[key];
        const isSelected = selected === key;
        return (
          <Pressable
            key={key}
            onPress={() => onSelect(isSelected ? null : key)}
            style={({ pressed }) => [
              styles.option,
              compact && styles.optionCompact,
              isSelected && { backgroundColor: palette.bg, borderColor: palette.border },
              pressed && styles.pressed
            ]}
          >
            <View style={[styles.topLine, compact && styles.topLineCompact]}>
              <Text style={[styles.scoreLabel, compact && styles.scoreLabelCompact, isSelected && { color: palette.border }]}>
                {compact ? option.score : `${palette.label} ${option.score}점`}
              </Text>
              {isSelected ? <AppIcon name="checkmark-circle" size={compact ? 14 : 17} color={palette.border} /> : null}
            </View>
            <Text
              adjustsFontSizeToFit={compact}
              minimumFontScale={0.72}
              numberOfLines={compact ? 1 : 2}
              style={[styles.shortLabel, compact && styles.shortLabelCompact, isSelected && styles.shortLabelSelected]}
            >
              {option.shortLabel}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 4
  },
  option: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    flex: 1,
    minHeight: 76,
    padding: 9
  },
  optionCompact: {
    borderRadius: radii.sm,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 4,
    paddingVertical: 5
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.99 }]
  },
  topLine: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 20
  },
  topLineCompact: {
    minHeight: 15
  },
  scoreLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "800"
  },
  scoreLabelCompact: {
    fontSize: 10
  },
  shortLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 18,
    marginTop: 8
  },
  shortLabelCompact: {
    fontSize: 10,
    lineHeight: 14,
    marginTop: 2,
    textAlign: "center"
  },
  shortLabelSelected: {
    fontWeight: "900"
  }
});
