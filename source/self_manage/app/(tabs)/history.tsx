import { AppIcon } from "@/components/AppIcon";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { ScreenContainer } from "@/components/ScreenContainer";
import { AppColors, radii } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { dateFromKey, formatKoreanDate, formatMonth, getMonthDays, shiftMonth } from "@/lib/date";
import { calculateDailyScore, calculateDailyXp, getRecordCategories, hasAnyEvaluation, hasCompletedAllQuests, sortedEnabledCategories } from "@/lib/scoring";
import { DailyRecord, EvaluationCategory, ScoreKey } from "@/types/app";

const WEEK_LABELS = ["일", "월", "화", "수", "목", "금", "토"];
const CALENDAR_HORIZONTAL_CHROME = 42;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function XpRing({ size, xp, recorded }: { size: number; xp: number; recorded: boolean }) {
  const { colors } = useAppData();
  const styles = createStyles(colors);
  const stroke = clamp(Math.round(size * 0.12), 4, 5);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(100, xp)) / 100;
  const color = !recorded ? colors.border : xp >= 75 ? colors.green : xp >= 45 ? colors.orange : colors.red;

  return (
    <View style={[styles.ringWrap, { height: size, width: size }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          fill="none"
          r={radius}
          stroke={colors.surfaceMuted}
          strokeWidth={stroke}
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          fill="none"
          r={radius}
          stroke={color}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - progress)}
          strokeLinecap="round"
          strokeWidth={stroke}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={[styles.ringText, { fontSize: size >= 38 ? 12 : 10 }, recorded && { color }]}>{recorded ? xp : "-"}</Text>
    </View>
  );
}

function ScoreDot({ scoreKey, size }: { scoreKey: ScoreKey | null; size: number }) {
  const { colors } = useAppData();
  const styles = createStyles(colors);
  const palettes = {
    green: { bg: colors.greenBg, border: colors.green, text: colors.green, label: "2" },
    orange: { bg: colors.orangeBg, border: colors.orange, text: colors.orange, label: "1" },
    red: { bg: colors.redBg, border: colors.red, text: colors.red, label: "0" }
  };

  if (!scoreKey) {
    return (
      <View style={[styles.scoreDotEmpty, { height: size, width: size }]}>
        <Text style={[styles.scoreDotEmptyText, { fontSize: size >= 38 ? 15 : 13 }]}>-</Text>
      </View>
    );
  }

  const palette = palettes[scoreKey];
  return (
    <View style={[styles.scoreDot, { backgroundColor: palette.bg, borderColor: palette.border, height: size, width: size }]}>
      <Text style={[styles.scoreDotText, { color: palette.text, fontSize: size >= 38 ? 17 : 15 }]}>{palette.label}</Text>
    </View>
  );
}

function findCategoryForDay(day: string, categoryId: string, record: DailyRecord | undefined, currentCategories: EvaluationCategory[], lifeDate: string) {
  const categories = getRecordCategories(record, currentCategories, day !== lifeDate);
  return categories.find((category) => category.id === categoryId);
}

export default function HistoryScreen() {
  const { colors, data, lifeDate } = useAppData();
  const { width } = useWindowDimensions();
  const calendarCellSize = Math.max(42, (width - CALENDAR_HORIZONTAL_CHROME) / 7);
  const calendarCellHeight = clamp(Math.round(calendarCellSize * 1.04), 48, 64);
  const calendarRingSize = clamp(Math.floor(calendarCellSize * 0.62), 30, 42);
  const cellDateSize = calendarCellSize >= 52 ? 13 : 11;
  const styles = createStyles(colors);
  const [month, setMonth] = useState(lifeDate.slice(0, 8) + "01");
  const days = useMemo(() => getMonthDays(month), [month]);
  const calendarCells = useMemo(() => {
    const firstDay = dateFromKey(days[0]).getDay();
    return [...Array.from({ length: firstDay }, () => null), ...days];
  }, [days]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const recordedDays = days.filter((day) => hasAnyEvaluation(data.records[day], data.settings.categories, day !== lifeDate));
  const [selectedDate, setSelectedDate] = useState(recordedDays[recordedDays.length - 1] ?? lifeDate);
  const selectedRecord = data.records[selectedDate];
  const selectedUsesSnapshot = selectedDate !== lifeDate;
  const selectedCategories = getRecordCategories(selectedRecord, data.settings.categories, selectedUsesSnapshot);
  const enabledCategories = sortedEnabledCategories(selectedCategories);
  const selectedCategory = selectedCategoryId ? enabledCategories.find((category) => category.id === selectedCategoryId) : null;
  const selectedScore = calculateDailyScore(selectedRecord, data.settings.categories, selectedUsesSnapshot);
  const selectedXp = calculateDailyXp(selectedRecord, data.settings.categories, data.quests[selectedDate], selectedUsesSnapshot);
  const quests = data.quests[selectedDate]?.quests ?? [];

  return (
    <ScreenContainer>
      <PageHeader icon="calendar-outline" title="기록" subtitle="월간 흐름을 한눈에 확인합니다" />

      <View style={styles.calendar}>
        <View style={styles.monthBar}>
          <Pressable onPress={() => setMonth((value) => shiftMonth(value, -1))} style={styles.monthButton}>
            <AppIcon name="chevron-back" size={18} color={colors.text} />
          </Pressable>
          <Text style={styles.monthText}>{formatMonth(month)}</Text>
          <Pressable onPress={() => setMonth((value) => shiftMonth(value, 1))} style={styles.monthButton}>
            <AppIcon name="chevron-forward" size={18} color={colors.text} />
          </Pressable>
        </View>
        <View style={styles.weekHeader}>
          {WEEK_LABELS.map((label) => (
            <Text key={label} style={styles.weekText}>{label}</Text>
          ))}
        </View>
        <View style={styles.calendarGrid}>
          {calendarCells.map((day, index) => {
            if (!day) return <View key={`empty-${index}`} style={[styles.dayCellPlaceholder, { height: calendarCellHeight }]} />;
            const record = data.records[day];
            const questSet = data.quests[day];
            const useSnapshot = day !== lifeDate;
            const xp = calculateDailyXp(record, data.settings.categories, questSet, useSnapshot);
            const recorded = hasAnyEvaluation(record, data.settings.categories, useSnapshot);
            const hasQuestProgress = Boolean(record && questSet?.quests.some((quest) => record.questCompletion[quest.id]));
            const questPerfect = hasCompletedAllQuests(record, questSet);
            const isSelected = selectedDate === day;
            const dayCategory = selectedCategoryId
              ? findCategoryForDay(day, selectedCategoryId, record, data.settings.categories, lifeDate)
              : null;
            const dayScoreKey = selectedCategoryId ? record?.categories[selectedCategoryId]?.selectedScoreKey ?? null : null;
            const hasCategoryScore = Boolean(dayCategory && dayScoreKey);

            return (
              <View key={day} style={[styles.dayCellWrap, { height: calendarCellHeight }, isSelected && styles.dayCellWrapSelected]}>
                <Pressable
                  onPress={() => setSelectedDate(day)}
                  style={[
                    styles.dayCell,
                    (selectedCategoryId ? hasCategoryScore : (recorded || hasQuestProgress)) && styles.dayCellRecorded
                  ]}
                >
                  <Text style={[styles.cellDate, { fontSize: cellDateSize }, isSelected && styles.cellDateSelected]}>{dateFromKey(day).getDate()}</Text>
                  {selectedCategoryId ? (
                    <ScoreDot scoreKey={dayScoreKey} size={calendarRingSize} />
                  ) : (
                    <XpRing size={calendarRingSize} xp={xp} recorded={recorded || hasQuestProgress} />
                  )}
                  {!selectedCategoryId && questPerfect ? (
                    <View style={styles.questCheck}>
                      <AppIcon name="checkmark" size={10} color={colors.white} />
                    </View>
                  ) : null}
                </Pressable>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.detail}>
        <View style={styles.detailHeader}>
          <View>
            <Text style={styles.detailTitle}>{formatKoreanDate(selectedDate)}</Text>
            {selectedCategory ? <Text style={styles.filterStatus}>{selectedCategory.name} 기준으로 캘린더 표시 중</Text> : null}
          </View>
          {selectedCategoryId ? (
            <Pressable onPress={() => setSelectedCategoryId(null)} style={styles.clearFilterButton}>
              <Text style={styles.clearFilterText}>전체</Text>
            </Pressable>
          ) : null}
        </View>
        {selectedRecord ? (
          <>
            <Text style={styles.detailScore}>총점 {selectedScore.score} / {selectedScore.maxScore} · {selectedXp} XP</Text>
            <View style={styles.detailGrid}>
              {enabledCategories.map((category) => {
                const categoryRecord = selectedRecord.categories[category.id];
                const selected = categoryRecord?.selectedScoreKey;
                return (
                  <Pressable
                    key={category.id}
                    onPress={() => setSelectedCategoryId((current) => (current === category.id ? null : category.id))}
                    style={({ pressed }) => [
                      styles.categoryTile,
                      selectedCategoryId === category.id && styles.categoryTileSelected,
                      pressed && styles.categoryTilePressed
                    ]}
                  >
                    <View style={styles.categoryTileTop}>
                      <Text style={styles.categoryName}>{category.name}</Text>
                      <AppIcon
                        name={selectedCategoryId === category.id ? "checkmark-circle" : "filter-outline"}
                        size={15}
                        color={selectedCategoryId === category.id ? colors.accent : colors.textMuted}
                      />
                    </View>
                    <Text style={styles.categoryValue}>
                      {selected ? `${category.options[selected].shortLabel} · ${category.options[selected].score}` : "미평가"}
                    </Text>
                    {categoryRecord?.note ? <Text style={styles.note}>{categoryRecord.note}</Text> : null}
                  </Pressable>
                );
              })}
            </View>
            {quests.filter((quest) => selectedRecord.questCompletion[quest.id]).length ? (
              quests.filter((quest) => selectedRecord.questCompletion[quest.id]).map((quest) => (
                <Text key={quest.id} numberOfLines={1} style={styles.detailLine}>• {quest.text}</Text>
              ))
            ) : (
              <Text style={styles.muted}>완료 퀘스트 없음</Text>
            )}
          </>
        ) : (
          <EmptyState message="이 날짜에는 기록이 없습니다." />
        )}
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
  monthBar: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 42,
    paddingHorizontal: 5
  },
  monthButton: {
    alignItems: "center",
    borderRadius: 999,
    height: 32,
    justifyContent: "center",
    width: 32
  },
  monthText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900"
  },
  calendar: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: 7,
    padding: 8
  },
  weekHeader: {
    flexDirection: "row",
    paddingHorizontal: 2
  },
  weekText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "900",
    textAlign: "center",
    width: "14.2857%"
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap"
  },
  dayCellPlaceholder: {
    padding: 1.5,
    width: "14.2857%"
  },
  dayCellWrap: {
    borderColor: "transparent",
    borderRadius: radii.sm,
    borderWidth: 2,
    padding: 1,
    width: "14.2857%"
  },
  dayCellWrapSelected: {
    borderColor: colors.accent
  },
  dayCell: {
    alignItems: "center",
    backgroundColor: colors.background,
    borderColor: "transparent",
    borderRadius: 6,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    paddingVertical: 2
  },
  dayCellRecorded: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border
  },
  questCheck: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderColor: colors.surface,
    borderRadius: 999,
    borderWidth: 1,
    height: 13,
    justifyContent: "center",
    position: "absolute",
    right: 3,
    top: 3,
    width: 13
  },
  cellDate: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "900"
  },
  cellDateSelected: {
    color: colors.accent
  },
  ringWrap: {
    alignItems: "center",
    height: 30,
    justifyContent: "center",
    marginTop: 1,
    width: 30
  },
  ringText: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: "900",
    position: "absolute"
  },
  scoreDot: {
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 2,
    height: 30,
    justifyContent: "center",
    marginTop: 1,
    width: 30
  },
  scoreDotText: {
    fontSize: 15,
    fontWeight: "900"
  },
  scoreDotEmpty: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: 1,
    height: 30,
    justifyContent: "center",
    marginTop: 1,
    width: 30
  },
  scoreDotEmptyText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "900"
  },
  detail: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    gap: 8,
    padding: 12
  },
  detailTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900"
  },
  detailHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10
  },
  filterStatus: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 3
  },
  clearFilterButton: {
    backgroundColor: colors.accentBg,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7
  },
  clearFilterText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "900"
  },
  detailScore: {
    color: colors.accent,
    fontSize: 15,
    fontWeight: "900"
  },
  detailLine: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 18
  },
  muted: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: "700"
  },
  detailGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6
  },
  categoryTile: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.sm,
    flexBasis: "48%",
    flexGrow: 1,
    gap: 4,
    minHeight: 58,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  categoryTileSelected: {
    backgroundColor: colors.accentBg,
    borderColor: colors.accent,
    borderWidth: 2
  },
  categoryTilePressed: {
    opacity: 0.78,
    transform: [{ scale: 0.985 }]
  },
  categoryTileTop: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 6
  },
  categoryName: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "900"
  },
  categoryValue: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800"
  },
  note: {
    color: colors.text,
    fontSize: 11
  }
});
