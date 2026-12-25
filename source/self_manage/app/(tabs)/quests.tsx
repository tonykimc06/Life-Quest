import { AppIcon } from "@/components/AppIcon";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { PageHeader } from "@/components/PageHeader";
import { ScreenContainer } from "@/components/ScreenContainer";
import { AppColors, radii } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { addDays, formatKoreanDate } from "@/lib/date";
import { Quest } from "@/types/app";

function makeQuest(text = ""): Quest {
  return { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, text };
}

export default function QuestsScreen() {
  const { colors, data, lifeDate, saveQuestSet } = useAppData();
  const styles = createStyles(colors);
  const inputRefs = useRef<Record<string, TextInput | null>>({});
  const [targetOffset, setTargetOffset] = useState<0 | 1>(0);
  const [pendingFocusId, setPendingFocusId] = useState<string | null>(null);
  const targetDate = useMemo(() => addDays(lifeDate, targetOffset), [lifeDate, targetOffset]);
  const savedQuestSet = data.quests[targetDate];
  const savedQuests = savedQuestSet?.quests ?? [];
  const [rows, setRows] = useState<Quest[]>(savedQuests.length ? savedQuests : [makeQuest()]);
  const [isSaved, setIsSaved] = useState(Boolean(savedQuestSet));

  useEffect(() => {
    const savedQuestsForDate = savedQuestSet?.quests ?? [];
    setRows(savedQuestsForDate.length ? savedQuestsForDate : [makeQuest()]);
    setIsSaved(Boolean(savedQuestSet));
  }, [targetDate, savedQuestSet]);

  useEffect(() => {
    if (!pendingFocusId) return;
    const timeout = setTimeout(() => {
      inputRefs.current[pendingFocusId]?.focus();
      setPendingFocusId(null);
    }, 0);
    return () => clearTimeout(timeout);
  }, [pendingFocusId, rows]);

  function updateText(id: string, text: string) {
    setIsSaved(false);
    setRows((current) => current.map((quest) => (quest.id === id ? { ...quest, text } : quest)));
  }

  function removeRow(id: string) {
    setIsSaved(false);
    delete inputRefs.current[id];
    setRows((current) => {
      const next = current.filter((quest) => quest.id !== id);
      return next.length ? next : [makeQuest()];
    });
  }

  function addRow(afterId?: string) {
    const nextQuest = makeQuest();
    setIsSaved(false);
    setPendingFocusId(nextQuest.id);
    setRows((current) => {
      if (!afterId) return [...current, nextQuest];
      const index = current.findIndex((quest) => quest.id === afterId);
      if (index < 0) return [...current, nextQuest];
      return [...current.slice(0, index + 1), nextQuest, ...current.slice(index + 1)];
    });
  }

  function save() {
    saveQuestSet(targetDate, rows);
    setIsSaved(true);
  }

  return (
    <ScreenContainer>
      <PageHeader icon="flag-outline" title="퀘스트" subtitle="오늘과 내일의 퀘스트를 씁니다" />

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{targetOffset === 0 ? "오늘" : "내일"}의 퀘스트 쓰기</Text>
          <Text style={styles.cardDate}>{formatKoreanDate(targetDate)}</Text>
        </View>
        <View style={styles.segmented}>
          {[
            { label: "오늘", value: 0 as const },
            { label: "내일", value: 1 as const }
          ].map((option) => {
            const selected = targetOffset === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => setTargetOffset(option.value)}
                style={[styles.segmentButton, selected && styles.segmentButtonSelected]}
              >
                <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </View>
        {rows.map((quest, index) => (
          <View key={quest.id} style={styles.inputRow}>
            <Text style={styles.number}>{index + 1}</Text>
            <TextInput
              blurOnSubmit={false}
              maxLength={60}
              onChangeText={(text) => updateText(quest.id, text)}
              onSubmitEditing={() => addRow(quest.id)}
              placeholder="퀘스트 입력"
              placeholderTextColor="#9AA3AD"
              ref={(input) => {
                inputRefs.current[quest.id] = input;
              }}
              returnKeyType="next"
              style={styles.input}
              value={quest.text}
            />
            <Pressable onPress={() => removeRow(quest.id)} style={styles.iconButton}>
              <AppIcon name="trash-outline" size={20} color={colors.textMuted} />
            </Pressable>
          </View>
        ))}

        <View style={styles.actions}>
          <Pressable
            onPress={() => addRow()}
            style={styles.secondaryButton}
          >
            <AppIcon name="add" size={19} color={colors.accent} />
            <Text style={styles.secondaryText}>추가</Text>
          </Pressable>
          <Pressable
            onPress={save}
            style={({ pressed }) => [
              styles.saveButton,
              isSaved && styles.saveButtonDone,
              pressed && styles.saveButtonPressed
            ]}
          >
            <AppIcon name={isSaved ? "checkmark-circle" : "save-outline"} size={19} color={isSaved ? colors.accent : colors.white} />
            <Text style={[styles.saveText, isSaved && styles.saveTextDone]}>{isSaved ? "저장됨" : "저장"}</Text>
          </Pressable>
        </View>
        {isSaved ? <Text style={[styles.helper, styles.helperSaved]}>현재 내용이 저장되어 있습니다.</Text> : null}
      </View>
    </ScreenContainer>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "900"
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: "700",
    marginTop: 6
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    gap: 12,
    padding: 14
  },
  cardHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10
  },
  cardTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900"
  },
  cardDate: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800"
  },
  segmented: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    flexDirection: "row",
    gap: 4,
    padding: 4
  },
  segmentButton: {
    alignItems: "center",
    borderRadius: radii.sm,
    flex: 1,
    justifyContent: "center",
    minHeight: 36
  },
  segmentButtonSelected: {
    backgroundColor: colors.surface,
    borderColor: colors.accent,
    borderWidth: 1
  },
  segmentText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: "900"
  },
  segmentTextSelected: {
    color: colors.accent
  },
  inputRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10
  },
  number: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: "900",
    width: 18
  },
  input: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    color: colors.text,
    flex: 1,
    fontSize: 15,
    minHeight: 48,
    paddingHorizontal: 12
  },
  iconButton: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    width: 44
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4
  },
  secondaryButton: {
    alignItems: "center",
    borderColor: colors.accent,
    borderRadius: radii.md,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 48
  },
  saveButton: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 48
  },
  saveButtonDone: {
    backgroundColor: colors.accentBg,
    borderColor: colors.accent,
    borderWidth: 2
  },
  saveButtonPressed: {
    opacity: 0.72,
    transform: [{ scale: 0.98 }]
  },
  secondaryText: {
    color: colors.accent,
    fontSize: 15,
    fontWeight: "900"
  },
  saveText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "900"
  },
  saveTextDone: {
    color: colors.accent
  },
  helper: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700"
  },
  helperSaved: {
    color: colors.accent,
    fontWeight: "900"
  }
});
