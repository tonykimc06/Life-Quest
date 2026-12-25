import { EvaluationCategory, DailyQuestSet, DailyRecord } from "../types/app";
import { addDays } from "./date";

export const FIRST_LEVEL_XP = 100;
export const LEVEL_XP_INCREMENT = 50;

export function sortedEnabledCategories(categories: EvaluationCategory[]) {
  return categories.filter((category) => category.enabled).sort((a, b) => a.order - b.order);
}

export function getRecordCategories(record: DailyRecord | undefined, categories: EvaluationCategory[], useSnapshot = true) {
  return useSnapshot && record?.categorySnapshot?.length ? record.categorySnapshot : categories;
}

export function calculateDailyScore(record: DailyRecord | undefined, categories: EvaluationCategory[], useSnapshot = true) {
  const enabled = sortedEnabledCategories(getRecordCategories(record, categories, useSnapshot));
  const maxScore = enabled.length * 2;
  const score = enabled.reduce((sum, category) => {
    const selected = record?.categories[category.id]?.selectedScoreKey;
    return selected ? sum + category.options[selected].score : sum;
  }, 0);
  return { score, maxScore };
}

export function calculateQuestXp(record: DailyRecord | undefined, questSet: DailyQuestSet | undefined) {
  const quests = questSet?.quests ?? [];
  if (!record || quests.length === 0) return 0;
  const completed = quests.filter((quest) => record.questCompletion[quest.id]).length;
  return Math.round((completed / quests.length) * 10);
}

export function hasCompletedAllQuests(record: DailyRecord | undefined, questSet: DailyQuestSet | undefined) {
  const quests = questSet?.quests ?? [];
  return Boolean(record && quests.length > 0 && quests.every((quest) => record.questCompletion[quest.id]));
}

export function calculateDailyXp(record: DailyRecord | undefined, categories: EvaluationCategory[], questSet?: DailyQuestSet, useSnapshot = true) {
  const { score, maxScore } = calculateDailyScore(record, categories, useSnapshot);
  const evaluationXp = !maxScore || !hasAnyEvaluation(record, categories, useSnapshot) ? 0 : Math.round((score / maxScore) * 100);
  return evaluationXp + calculateQuestXp(record, questSet);
}

export function hasAnyEvaluation(record: DailyRecord | undefined, categories: EvaluationCategory[], useSnapshot = true) {
  if (!record) return false;
  return sortedEnabledCategories(getRecordCategories(record, categories, useSnapshot)).some(
    (category) => record.categories[category.id]?.selectedScoreKey !== null && record.categories[category.id]?.selectedScoreKey !== undefined
  );
}

export function calculateTotalXp(
  records: Record<string, DailyRecord>,
  categories: EvaluationCategory[],
  quests: Record<string, DailyQuestSet>,
  excludeLifeDate?: string
) {
  return Object.values(records).reduce((sum, record) => {
    if (record.lifeDate === excludeLifeDate) return sum;
    return sum + calculateDailyXp(record, categories, quests[record.lifeDate]);
  }, 0);
}

export function getLevel(totalXp: number) {
  let level = 1;
  let remainingXp = totalXp;
  let requiredXp = FIRST_LEVEL_XP;

  while (remainingXp >= requiredXp) {
    remainingXp -= requiredXp;
    level += 1;
    requiredXp += LEVEL_XP_INCREMENT;
  }

  return {
    level,
    progressXp: remainingXp,
    nextLevelXp: requiredXp
  };
}

export function calculateStreak(today: string, records: Record<string, DailyRecord>, categories: EvaluationCategory[]) {
  const todayRecorded = hasAnyEvaluation(records[today], categories, false);
  let cursor = todayRecorded ? today : addDays(today, -1);
  let streak = 0;

  while (hasAnyEvaluation(records[cursor], categories, cursor !== today)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}
