import { PendingCompetitionSync } from "../features/competitions/types";

export function mergePendingSync(items: PendingCompetitionSync[], next: PendingCompetitionSync) {
  const withoutSameField = items.filter((item) => (
    item.competition_id !== next.competition_id ||
    item.life_date !== next.life_date ||
    item.category_key !== next.category_key
  ));
  return [...withoutSameField, { ...next, retry_count: next.retry_count ?? 0 }];
}
