import { AppSettings, EvaluationCategory } from "@/types/app";

export const SCORE_ORDER = ["green", "orange", "red"] as const;

export const DEFAULT_CATEGORIES: EvaluationCategory[] = [
  {
    id: "quest",
    name: "퀘스트",
    icon: "flag-outline",
    enabled: true,
    order: 0,
    options: {
      green: { key: "green", score: 2, shortLabel: "100%" },
      orange: { key: "orange", score: 1, shortLabel: "50%+" },
      red: { key: "red", score: 0, shortLabel: "0%+" }
    }
  },
  {
    id: "meal",
    name: "식단",
    icon: "restaurant-outline",
    enabled: true,
    order: 1,
    options: {
      green: { key: "green", score: 2, shortLabel: "4끼+" },
      orange: { key: "orange", score: 1, shortLabel: "3끼" },
      red: { key: "red", score: 0, shortLabel: "2끼↓" }
    }
  },
  {
    id: "sleep",
    name: "수면",
    icon: "moon-outline",
    enabled: true,
    order: 2,
    options: {
      green: { key: "green", score: 2, shortLabel: "7시간↓" },
      orange: { key: "orange", score: 1, shortLabel: "9시간↓" },
      red: { key: "red", score: 0, shortLabel: "9시간↑" }
    }
  },
  {
    id: "exercise",
    name: "운동",
    icon: "barbell-outline",
    enabled: true,
    order: 3,
    options: {
      green: { key: "green", score: 2, shortLabel: "헬스장" },
      orange: { key: "orange", score: 1, shortLabel: "홈트" },
      red: { key: "red", score: 0, shortLabel: "휴식" }
    }
  },
  {
    id: "relationship",
    name: "인간관계",
    icon: "people-outline",
    enabled: true,
    order: 4,
    options: {
      green: { key: "green", score: 2, shortLabel: "호감 행동" },
      orange: { key: "orange", score: 1, shortLabel: "무난함" },
      red: { key: "red", score: 0, shortLabel: "비호 행동" }
    }
  },
  {
    id: "finance",
    name: "경제활동",
    icon: "wallet-outline",
    enabled: true,
    order: 5,
    options: {
      green: { key: "green", score: 2, shortLabel: "식사 버스" },
      orange: { key: "orange", score: 1, shortLabel: "술자리" },
      red: { key: "red", score: 0, shortLabel: "택시 인뽑" }
    }
  },
  {
    id: "skin",
    name: "피부",
    icon: "sparkles-outline",
    description: "물 2L, 세안2회, 양치2회, 선크림, 배게, 영양제",
    enabled: true,
    order: 6,
    options: {
      green: { key: "green", score: 2, shortLabel: "모두 완료" },
      orange: { key: "orange", score: 1, shortLabel: "누락 1" },
      red: { key: "red", score: 0, shortLabel: "누락 2+" }
    }
  },
  {
    id: "dopamine",
    name: "도파민",
    icon: "flash-outline",
    description: "숏폼시청시간",
    enabled: true,
    order: 7,
    options: {
      green: { key: "green", score: 2, shortLabel: "1시간↓" },
      orange: { key: "orange", score: 1, shortLabel: "3시간↓" },
      red: { key: "red", score: 0, shortLabel: "3시간↑" }
    }
  }
];

export const DEFAULT_SETTINGS: AppSettings = {
  dayStartHour: 4,
  themeMode: "system",
  categories: DEFAULT_CATEGORIES,
  deletedCategoryIds: []
};
