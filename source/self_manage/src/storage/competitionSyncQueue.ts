import AsyncStorage from "@react-native-async-storage/async-storage";
import { PendingCompetitionSync } from "@/features/competitions/types";
import { mergePendingSync } from "@/storage/competitionSyncQueueCore";

const QUEUE_PREFIX = "competitionSyncQueue:v1";

function keyForUser(userId: string) {
  return `${QUEUE_PREFIX}:${userId}`;
}

export async function loadCompetitionSyncQueue(userId: string) {
  const raw = await AsyncStorage.getItem(keyForUser(userId));
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed as PendingCompetitionSync[] : [];
  } catch {
    return [];
  }
}

export async function saveCompetitionSyncQueue(userId: string, items: PendingCompetitionSync[]) {
  await AsyncStorage.setItem(keyForUser(userId), JSON.stringify(items));
}

export async function enqueueCompetitionSync(userId: string, next: PendingCompetitionSync) {
  const queue = await loadCompetitionSyncQueue(userId);
  const merged = mergePendingSync(queue, next);
  await saveCompetitionSyncQueue(userId, merged);
  return merged;
}

export async function removeCompetitionSync(userId: string, target: PendingCompetitionSync) {
  const queue = await loadCompetitionSyncQueue(userId);
  const filtered = queue.filter((item) => (
    item.competition_id !== target.competition_id ||
    item.life_date !== target.life_date ||
    item.category_key !== target.category_key
  ));
  await saveCompetitionSyncQueue(userId, filtered);
  return filtered;
}
