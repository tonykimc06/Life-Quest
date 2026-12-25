import { AppIcon } from "@/components/AppIcon";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { ScreenContainer } from "@/components/ScreenContainer";
import { AppColors, radii } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { createCompetition } from "@/features/competitions/api/competitions";
import { validateCompetitionInput } from "@/features/competitions/utils/validation";
import { addDays } from "@/lib/date";
import { sortedEnabledCategories } from "@/lib/scoring";

export default function CreateCompetitionScreen() {
  const router = useRouter();
  const { colors, data, lifeDate } = useAppData();
  const styles = createStyles(colors);
  const [name, setName] = useState("7일 라이프 배틀");
  const [selected, setSelected] = useState(() => new Set(sortedEnabledCategories(data.settings.categories).map((category) => category.id)));
  const [saving, setSaving] = useState(false);
  const categories = sortedEnabledCategories(data.settings.categories);

  async function save() {
    const picked = categories.filter((category) => selected.has(category.id));
    const input = {
      name,
      startDate: lifeDate,
      endDate: addDays(lifeDate, 6),
      dayStartHour: data.settings.dayStartHour,
      maxMembers: 12,
      fairModeEnabled: true,
      showQuestProgress: true,
      categories: picked.map((category, index) => ({
        categoryKey: category.id,
        name: category.name,
        icon: category.icon,
        description: category.description ?? null,
        sortOrder: index,
        greenLabel: category.options.green.shortLabel,
        orangeLabel: category.options.orange.shortLabel,
        redLabel: category.options.red.shortLabel
      }))
    };
    const validation = validateCompetitionInput(input);
    if (validation) {
      Alert.alert("확인", validation);
      return;
    }
    let competitionId: string | null = null;
    try {
      setSaving(true);
      const competition = await createCompetition(input);
      competitionId = competition.id;
    } catch (err) {
      console.warn("Failed to create competition", err);
      Alert.alert("생성 실패", err instanceof Error ? err.message : "경쟁방을 만들지 못했습니다.");
    } finally {
      setSaving(false);
    }
    if (competitionId) {
      router.push(`/competition/${competitionId}`);
    }
  }

  return (
    <ScreenContainer>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.top}>
        <Pressable onPress={() => router.back()} style={styles.iconButton}>
          <AppIcon name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <View style={styles.titleWrap}>
          <Text style={styles.title}>경쟁방 만들기</Text>
          <Text style={styles.subtitle}>오늘 기준으로 7일 경쟁을 시작합니다</Text>
        </View>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>방 이름</Text>
        <TextInput value={name} onChangeText={setName} style={styles.input} placeholderTextColor={colors.textMuted} />
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>평가항목</Text>
        <View style={styles.chipGrid}>
          {categories.map((category) => {
            const active = selected.has(category.id);
            return (
              <Pressable
                key={category.id}
                onPress={() => setSelected((current) => {
                  const next = new Set(current);
                  if (next.has(category.id)) next.delete(category.id);
                  else next.add(category.id);
                  return next;
                })}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{category.name}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <Pressable onPress={save} disabled={saving} style={styles.saveButton}>
        <Text style={styles.saveText}>{saving ? "생성 중" : "초대코드 만들기"}</Text>
      </Pressable>
    </ScreenContainer>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  top: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    minHeight: 48
  },
  iconButton: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 44
  },
  titleWrap: {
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
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: 12,
    padding: 14
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "900"
  },
  input: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    color: colors.text,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 12
  },
  chipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  chip: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  chipActive: {
    backgroundColor: colors.accentBg,
    borderColor: colors.accent
  },
  chipText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "900"
  },
  chipTextActive: {
    color: colors.accent
  },
  saveButton: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    justifyContent: "center",
    minHeight: 52
  },
  saveText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "900"
  }
});
