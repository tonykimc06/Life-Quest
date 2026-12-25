import { AppIcon, AppIconName } from "@/components/AppIcon";
import { StyleSheet, Text, View } from "react-native";
import { AppColors } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";

export function PageHeader({
  icon,
  title,
  subtitle
}: {
  icon: AppIconName;
  title: string;
  subtitle: string;
}) {
  const { colors } = useAppData();
  const styles = createStyles(colors);

  return (
    <View style={styles.wrap}>
      <View style={styles.iconBox}>
        <AppIcon name={icon} size={19} color={colors.accent} />
      </View>
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  wrap: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    minHeight: 48
  },
  iconBox: {
    alignItems: "center",
    backgroundColor: colors.accentBg,
    borderRadius: 10,
    height: 38,
    justifyContent: "center",
    width: 38
  },
  copy: {
    flex: 1,
    minWidth: 0
  },
  title: {
    color: colors.text,
    fontSize: 21,
    fontWeight: "900"
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 2
  }
});
