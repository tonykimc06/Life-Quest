export type ScoreKey = "green" | "orange" | "red";
export type ScoreValue = 0 | 1 | 2;
export type ThemeMode = "system" | "light" | "dark";

export interface ScoreOption {
  key: ScoreKey;
  score: ScoreValue;
  shortLabel: string;
}

export interface EvaluationCategory {
  id: string;
  name: string;
  icon: string;
  description?: string;
  enabled: boolean;
  order: number;
  options: Record<ScoreKey, ScoreOption>;
}

export interface DailyCategoryRecord {
  selectedScoreKey: ScoreKey | null;
  note: string;
  metadata?: {
    mealCount?: number;
    autoSource?: "quest_completion" | "meal_count";
  };
}

export interface Quest {
  id: string;
  text: string;
}

export interface DailyQuestSet {
  lifeDate: string;
  quests: Quest[];
  updatedAt: string;
}

export interface DailyRecord {
  lifeDate: string;
  categories: Record<string, DailyCategoryRecord>;
  categorySnapshot?: EvaluationCategory[];
  questCompletion: Record<string, boolean>;
  updatedAt: string;
}

export interface AppSettings {
  dayStartHour: number;
  themeMode: ThemeMode;
  categories: EvaluationCategory[];
  deletedCategoryIds?: string[];
}

export interface AppData {
  settings: AppSettings;
  records: Record<string, DailyRecord>;
  quests: Record<string, DailyQuestSet>;
}
