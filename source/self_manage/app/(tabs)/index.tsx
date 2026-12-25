import { Link } from "expo-router";
import { AppIcon, AppIconName } from "@/components/AppIcon";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { EvaluationCard } from "@/components/EvaluationCard";
import { ScreenContainer } from "@/components/ScreenContainer";
import { XpProgress } from "@/components/XpProgress";
import { SCORE_ORDER } from "@/constants/defaults";
import { AppColors, radii } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { useCompetitionSync } from "@/features/competitions/hooks/useCompetitionSync";
import { formatKoreanDate } from "@/lib/date";
import { calculateQuestXp, sortedEnabledCategories } from "@/lib/scoring";
import { DailyCategoryRecord, EvaluationCategory, ScoreKey } from "@/types/app";

function formatHour(hour: number) {
  if (hour === 0) return "자정 12시";
  if (hour === 12) return "정오 12시";
  return hour < 12 ? `오전 ${hour}시` : `오후 ${hour - 12}시`;
}

function questScore(completed: number, total: number): ScoreKey | null {
  if (!total) return null;
  const ratio = completed / total;
  if (ratio >= 1) return "green";
  if (ratio >= 0.5) return "orange";
  return "red";
}

function mealScore(count: number): ScoreKey | null {
  if (count <= 0) return null;
  if (count >= 4) return "green";
  if (count >= 3) return "orange";
  return "red";
}

export default function TodayScreen() {
  const {
    data,
    lifeDate,
    stats,
    todayQuestSet,
    todayRecord,
    updateCategoryNote,
    updateCategoryRecordMeta,
    updateCategoryScore,
    updateQuestCompletion
  } = useAppData();
  const { colors } = useAppData();
  const { syncCategoryScore } = useCompetitionSync();
  const styles = createStyles(colors);
  const categories = sortedEnabledCategories(data.settings.categories);
  const questXp = calculateQuestXp(todayRecord, todayQuestSet);
  const completedQuestCount = todayQuestSet.quests.filter((quest) => todayRecord.questCompletion[quest.id]).length;
  const categoryRows = Array.from({ length: Math.ceil(categories.length / 2) }, (_, index) =>
    categories.slice(index * 2, index * 2 + 2)
  );

  useEffect(() => {
    const score = questScore(completedQuestCount, todayQuestSet.quests.length);
    const current = todayRecord.categories.quest;
    if (current?.selectedScoreKey === score && current?.metadata?.autoSource === "quest_completion") return;
    updateCategoryScore("quest", score);
    updateCategoryRecordMeta("quest", { autoSource: "quest_completion" });
    if (score) syncCategoryScore(lifeDate, "quest", score);
  }, [completedQuestCount, lifeDate, syncCategoryScore, todayQuestSet.quests.length, todayRecord.categories.quest, updateCategoryRecordMeta, updateCategoryScore]);

  useEffect(() => {
    const count = todayRecord.categories.meal?.metadata?.mealCount ?? 0;
    const score = mealScore(count);
    const current = todayRecord.categories.meal;
    if (current?.selectedScoreKey === score && current?.metadata?.autoSource === "meal_count") return;
    updateCategoryScore("meal", score);
    updateCategoryRecordMeta("meal", { mealCount: count, autoSource: "meal_count" });
    if (score) syncCategoryScore(lifeDate, "meal", score);
  }, [lifeDate, syncCategoryScore, todayRecord.categories.meal, updateCategoryRecordMeta, updateCategoryScore]);

  function updateMealCount(nextCount: number) {
    const score = mealScore(nextCount);
    updateCategoryScore("meal", score);
    updateCategoryRecordMeta("meal", { mealCount: nextCount, autoSource: "meal_count" });
    if (score) syncCategoryScore(lifeDate, "meal", score);
  }

  return (
    <ScreenContainer>
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View>
            <Text style={styles.date}>{formatKoreanDate(lifeDate)}</Text>
            <View style={styles.dateMetaRow}>
              <Text style={styles.caption}>하루 기준: {formatHour(data.settings.dayStartHour)} 리셋</Text>
              <View style={styles.streakBadge}>
                <AppIcon name="flame" size={13} color={colors.accent} />
                <Text style={styles.streakText}>{stats.streak}일 연속</Text>
              </View>
            </View>
          </View>
          <View style={styles.levelWrap}>
            <View style={styles.levelPill}>
              <Text style={styles.levelText}>Lv. {stats.level}</Text>
            </View>
            {stats.willLevelUpToday ? (
              <View style={styles.levelUpPill}>
                <AppIcon name="sparkles" size={12} color={colors.accent} />
                <Text style={styles.levelUpText}>Lv. {stats.projectedLevel} 예정</Text>
              </View>
            ) : null}
          </View>
        </View>
        <XpProgress
          value={stats.progressXp}
          max={stats.nextLevelXp}
          previewValue={stats.todayProjectedXp}
        />
        <View style={styles.statsRow}>
          <Text style={styles.statText}>오늘 점수 {stats.todayScore} / {stats.todayMaxScore}</Text>
        </View>
      </View>

      <View style={styles.questStrip}>
        <View style={styles.sectionHeaderCompact}>
          <View>
            <Text style={styles.sectionTitle}>오늘의 퀘스트</Text>
            <Text style={styles.questReward}>+{questXp} / 10 XP</Text>
          </View>
          <Link href="/quests" asChild>
            <Pressable style={styles.inlineQuestButton}>
              <AppIcon name="add" size={16} color={colors.accent} />
              <Text style={styles.inlineQuestText}>오늘 퀘스트 쓰기</Text>
            </Pressable>
          </Link>
        </View>
        {todayQuestSet.quests.length ? (
          <View style={styles.questChips}>
            {todayQuestSet.quests.map((quest) => {
              const completed = Boolean(todayRecord.questCompletion[quest.id]);
              return (
                <Pressable
                  key={quest.id}
                  onPress={() => updateQuestCompletion(quest.id, !completed)}
                  style={[styles.questChip, completed && styles.questChipDone]}
                >
                  <AppIcon
                    name={completed ? "checkmark-circle" : "ellipse-outline"}
                    size={17}
                    color={completed ? colors.green : colors.textMuted}
                  />
                  <Text numberOfLines={1} style={[styles.questChipText, completed && styles.questChipTextDone]}>
                    {quest.text}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <Text style={styles.emptyQuestText}>등록된 오늘의 퀘스트가 없습니다.</Text>
        )}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>갓생 평가항목</Text>
      </View>
      <View style={styles.compactList}>
        {categoryRows.map((row) => (
          <View key={row.map((category) => category.id).join("-")} style={styles.categoryRow}>
            {row.map((category) => (
              <View key={category.id} style={styles.categoryGridItem}>
                {category.id === "quest" ? (
                  <AutoStatusCard category={category} onNoteChange={(note) => updateCategoryNote(category.id, note)} record={todayRecord.categories.quest} />
                ) : category.id === "meal" ? (
                  <MealCard
                    category={category}
                    count={todayRecord.categories.meal?.metadata?.mealCount ?? 0}
                    onChange={updateMealCount}
                    onNoteChange={(note) => updateCategoryNote(category.id, note)}
                    record={todayRecord.categories.meal}
                  />
                ) : (
                  <EvaluationCard
                    category={category}
                    compact
                    hiddenNoteTexts={
                      category.id === "exercise"
                        ? ["오운완 사진 인증", "헬스장 메모"]
                        : category.id === "dopamine"
                          ? ["iOS 스크린타임 자동화 권한 필요"]
                          : []
                    }
                    style={styles.equalHeightCard}
                    record={todayRecord.categories[category.id]}
                    onSelect={(score) => {
                      updateCategoryScore(category.id, score);
                      if (score) syncCategoryScore(lifeDate, category.id, score);
                    }}
                    onNoteChange={(note) => updateCategoryNote(category.id, note)}
                  />
                )}
              </View>
            ))}
            {row.length === 1 ? <View style={styles.categoryGridItem} /> : null}
          </View>
        ))}
      </View>
    </ScreenContainer>
  );
}

function scorePalette(colors: AppColors, key: ScoreKey) {
  if (key === "green") return { backgroundColor: colors.greenBg, borderColor: colors.green, color: colors.green };
  if (key === "orange") return { backgroundColor: colors.orangeBg, borderColor: colors.orange, color: colors.orange };
  return { backgroundColor: colors.redBg, borderColor: colors.red, color: colors.red };
}

function isAutoGeneratedNote(record?: DailyCategoryRecord) {
  if (!record?.metadata?.autoSource || !record.note) return false;
  if (record.metadata.autoSource === "quest_completion") {
    return record.note.startsWith("퀘스트 ") || record.note === "등록된 퀘스트 없음";
  }
  return record.metadata.autoSource === "meal_count" && record.note.startsWith("식사 ");
}

function visibleNote(record?: DailyCategoryRecord) {
  if (!record?.note || isAutoGeneratedNote(record)) return "";
  return record.note;
}

function AutoNoteControls({ record, onNoteChange }: { record?: DailyCategoryRecord; onNoteChange: (note: string) => void }) {
  const { colors } = useAppData();
  const styles = createStyles(colors);
  const note = visibleNote(record);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState(note);

  useEffect(() => {
    setNoteDraft(note);
  }, [note]);

  return (
    <>
      <Pressable onPress={() => setNoteOpen((value) => !value)} style={styles.autoNoteButton}>
        <AppIcon name={noteOpen ? "chatbox" : "chatbox-outline"} size={17} color={colors.textMuted} />
        <Text style={styles.autoNoteButtonText}>{note ? "메모 수정" : "메모 추가"}</Text>
      </Pressable>
      {noteOpen ? (
        <View style={styles.autoNoteEditor}>
          <TextInput
            multiline
            onChangeText={setNoteDraft}
            placeholder="짧게 기록하기"
            placeholderTextColor="#9AA3AD"
            style={styles.autoNoteInput}
            value={noteDraft}
          />
          <Pressable
            onPress={() => {
              onNoteChange(noteDraft);
              setNoteOpen(false);
            }}
            style={styles.autoConfirmButton}
          >
            <Text style={styles.autoConfirmText}>확인</Text>
          </Pressable>
        </View>
      ) : note ? (
        <Text style={styles.autoNotePreview}>{note}</Text>
      ) : null}
    </>
  );
}

function DisabledScoreButtons({ category, selected }: { category: EvaluationCategory; selected: ScoreKey | null }) {
  const { colors } = useAppData();
  const styles = createStyles(colors);
  return (
    <View style={styles.disabledScoreRow}>
      {SCORE_ORDER.map((key) => {
        const option = category.options[key];
        const isSelected = selected === key;
        const palette = scorePalette(colors, key);
        return (
          <View key={key} style={[styles.disabledScoreButton, isSelected && { backgroundColor: palette.backgroundColor, borderColor: palette.borderColor, opacity: 1 }]}>
            <View style={styles.disabledScoreTopLine}>
              <Text style={[styles.disabledScoreTop, isSelected && { color: palette.color }]}>{option.score}</Text>
              {isSelected ? <AppIcon name="checkmark-circle" size={14} color={palette.color} /> : null}
            </View>
            <Text
              adjustsFontSizeToFit
              minimumFontScale={0.72}
              numberOfLines={1}
              style={[styles.disabledScoreLabel, isSelected && styles.disabledScoreLabelActive]}
            >
              {option.shortLabel}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function AutoStatusCard({ category, onNoteChange, record }: { category: EvaluationCategory; onNoteChange: (note: string) => void; record?: DailyCategoryRecord }) {
  const { colors } = useAppData();
  const styles = createStyles(colors);
  return (
    <View style={[styles.autoCard, styles.equalHeightCard]}>
      <View style={styles.autoHeader}>
        <View style={styles.autoIconBox}>
          <AppIcon name={category.icon as AppIconName} size={17} color={colors.accent} />
        </View>
        <View style={styles.autoTitleWrap}>
          <Text style={styles.autoTitle}>{category.name}</Text>
        </View>
      </View>
      <DisabledScoreButtons category={category} selected={record?.selectedScoreKey ?? null} />
      <AutoNoteControls record={record} onNoteChange={onNoteChange} />
    </View>
  );
}

function MealCard({ category, count, onChange, onNoteChange, record }: { category: EvaluationCategory; count: number; onChange: (count: number) => void; onNoteChange: (note: string) => void; record?: DailyCategoryRecord }) {
  const { colors } = useAppData();
  const styles = createStyles(colors);
  return (
    <View style={[styles.autoCard, styles.equalHeightCard]}>
      <View style={styles.mealHeader}>
        <View style={styles.mealTitleHeader}>
          <View style={styles.autoIconBox}>
            <AppIcon name={category.icon as AppIconName} size={17} color={colors.accent} />
          </View>
          <View style={styles.autoTitleWrap}>
            <Text style={styles.autoTitle}>{category.name}</Text>
          </View>
        </View>
        <View style={styles.counterRow}>
          <Pressable onPress={() => onChange(Math.max(0, count - 1))} style={styles.counterButton}>
            <AppIcon name="remove" size={15} color={colors.accent} />
          </Pressable>
          <Text style={styles.counterText}>{count}끼</Text>
          <Pressable onPress={() => onChange(count + 1)} style={styles.counterButton}>
            <AppIcon name="add" size={15} color={colors.accent} />
          </Pressable>
        </View>
      </View>
      <DisabledScoreButtons category={category} selected={record?.selectedScoreKey ?? null} />
      <AutoNoteControls record={record} onNoteChange={onNoteChange} />
    </View>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  hero: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    gap: 9,
    padding: 12
  },
  heroTop: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12
  },
  date: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "900"
  },
  caption: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4
  },
  dateMetaRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 4
  },
  streakBadge: {
    alignItems: "center",
    backgroundColor: colors.accentBg,
    borderColor: colors.accent,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4
  },
  streakText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "900"
  },
  levelPill: {
    backgroundColor: colors.accentBg,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  levelWrap: {
    alignItems: "flex-end",
    gap: 5
  },
  levelText: {
    color: colors.accent,
    fontSize: 15,
    fontWeight: "900"
  },
  levelUpPill: {
    alignItems: "center",
    backgroundColor: colors.accentBg,
    borderColor: colors.accent,
    borderWidth: 1,
    borderRadius: 999,
    flexDirection: "row",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4
  },
  levelUpText: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: "900"
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12
  },
  statText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800"
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900"
  },
  sectionHeaderCompact: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8
  },
  compactList: {
    gap: 6
  },
  categoryRow: {
    alignItems: "stretch",
    flexDirection: "row",
    gap: 6
  },
  categoryGridItem: {
    flex: 1
  },
  equalHeightCard: {
    flex: 1
  },
  autoCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  autoHeader: {
    alignItems: "center",
    flexDirection: "row",
    flex: 1,
    gap: 8,
    minWidth: 0
  },
  autoIconBox: {
    alignItems: "center",
    backgroundColor: colors.accentBg,
    borderRadius: 9,
    height: 30,
    justifyContent: "center",
    width: 30
  },
  autoTitleWrap: {
    flex: 1,
    minWidth: 0
  },
  autoTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "900"
  },
  disabledScoreRow: {
    flexDirection: "row",
    gap: 4
  },
  disabledScoreButton: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radii.sm,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: 44,
    opacity: 0.62,
    paddingHorizontal: 4,
    paddingVertical: 5
  },
  disabledScoreTopLine: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 15,
    width: "100%"
  },
  disabledScoreTop: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: "900",
    lineHeight: 12
  },
  disabledScoreLabel: {
    color: colors.text,
    fontSize: 10,
    fontWeight: "700",
    lineHeight: 14,
    marginTop: 2,
    textAlign: "center"
  },
  disabledScoreLabelActive: {
    fontWeight: "900"
  },
  mealHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4,
    justifyContent: "space-between"
  },
  mealTitleHeader: {
    alignItems: "center",
    flexDirection: "row",
    flexShrink: 0,
    gap: 7,
    minWidth: 68
  },
  counterRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 3,
    justifyContent: "flex-end",
    marginRight: -2
  },
  counterButton: {
    alignItems: "center",
    backgroundColor: colors.accentBg,
    borderRadius: 999,
    height: 24,
    justifyContent: "center",
    width: 24
  },
  counterText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "900",
    minWidth: 28,
    textAlign: "center"
  },
  autoNoteButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: 6,
    minHeight: 28,
    paddingHorizontal: 4
  },
  autoNoteButtonText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800"
  },
  autoNoteEditor: {
    alignItems: "stretch",
    flexDirection: "row",
    gap: 6
  },
  autoNoteInput: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    color: colors.text,
    flex: 1,
    fontSize: 12,
    minHeight: 46,
    padding: 8,
    textAlignVertical: "top"
  },
  autoConfirmButton: {
    alignItems: "center",
    alignSelf: "stretch",
    backgroundColor: colors.accent,
    borderRadius: radii.sm,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 10
  },
  autoConfirmText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "900"
  },
  autoNotePreview: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600"
  },
  questStrip: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  questChips: {
    gap: 6
  },
  questReward: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "800",
    marginTop: 2
  },
  questChip: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    flexDirection: "row",
    gap: 7,
    minHeight: 34,
    paddingHorizontal: 9
  },
  questChipDone: {
    backgroundColor: colors.greenBg
  },
  questChipText: {
    color: colors.text,
    flex: 1,
    fontSize: 13,
    fontWeight: "800"
  },
  questChipTextDone: {
    color: colors.green,
    textDecorationLine: "line-through"
  },
  emptyQuestText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700"
  },
  inlineQuestButton: {
    alignItems: "center",
    flexDirection: "row",
    gap: 3,
    minHeight: 34
  },
  inlineQuestText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "900"
  },
  linkButton: {
    minHeight: 44,
    justifyContent: "center"
  },
  linkText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: "900"
  },
  primaryButton: {
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16
  },
  primaryText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "900"
  }
});
