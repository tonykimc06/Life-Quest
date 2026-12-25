import { useCallback, useMemo } from "react";
import { ScoreKey } from "@/types/app";

export function useCompetitionSync() {
  const refresh = useCallback(async () => undefined, []);
  const retryQueue = useCallback(async () => undefined, []);
  const syncCategoryScore = useCallback(async (_lifeDate: string, _categoryKey: string, _scoreKey: ScoreKey) => undefined, []);

  return useMemo(() => ({
    activeCompetitions: [],
    pendingCount: 0,
    refresh,
    retryQueue,
    syncCategoryScore
  }), [refresh, retryQueue, syncCategoryScore]);
}
