export interface RankableScore {
  user_id: string;
  total_xp: number;
  completed_days: number;
  display_name?: string | null;
}

export interface RankedScore extends RankableScore {
  rank: number;
}

export function rankWithTies<T extends RankableScore>(entries: T[]): (T & { rank: number })[] {
  const ordered = [...entries].sort((a, b) => {
    if (b.total_xp !== a.total_xp) return b.total_xp - a.total_xp;
    if (b.completed_days !== a.completed_days) return b.completed_days - a.completed_days;
    return a.user_id.localeCompare(b.user_id);
  });

  let previous: T | null = null;
  let previousRank = 0;
  return ordered.map((entry, index) => {
    const rank = previous && previous.total_xp === entry.total_xp && previous.completed_days === entry.completed_days
      ? previousRank
      : index + 1;
    previous = entry;
    previousRank = rank;
    return { ...entry, rank };
  });
}
