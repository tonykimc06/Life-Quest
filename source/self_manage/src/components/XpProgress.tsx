import { type DimensionValue, StyleSheet, Text, View } from "react-native";
import { AppColors, radii } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";

export function XpProgress({
  value,
  max,
  previewValue = 0
}: {
  value: number;
  max: number;
  previewValue?: number;
}) {
  const { colors } = useAppData();
  const styles = createStyles(colors);
  const ratio = max > 0 ? Math.min(1, value / max) : 0;
  const previewRatio = max > 0 ? Math.min(1, (value + previewValue) / max) : 0;
  const addedRatio = Math.max(0, previewRatio - ratio);
  const fillWidth: DimensionValue = `${ratio * 100}%`;
  const previewWidth: DimensionValue = `${previewRatio * 100}%`;
  return (
    <View style={styles.wrap}>
      <View style={styles.track}>
        {addedRatio > 0 ? (
          <View style={[styles.previewFill, { width: previewWidth }]} />
        ) : null}
        <View style={[styles.fill, { width: fillWidth }]} />
      </View>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{value} / {max} XP</Text>
        {previewValue > 0 ? <Text style={styles.previewLabel}>+{previewValue}</Text> : null}
      </View>
    </View>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  wrap: {
    gap: 8
  },
  track: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    height: 10,
    overflow: "hidden",
    position: "relative"
  },
  fill: {
    backgroundColor: colors.accent,
    borderRadius: radii.sm,
    height: "100%"
  },
  previewFill: {
    backgroundColor: colors.accent,
    height: "100%",
    left: 0,
    opacity: 0.28,
    position: "absolute",
    top: 0
  },
  labelRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  label: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700"
  },
  previewLabel: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: "900"
  },
});
