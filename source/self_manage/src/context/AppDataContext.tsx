import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState, useColorScheme } from "react-native";
import { DEFAULT_SETTINGS } from "@/constants/defaults";
import { AppColors, darkColors, lightColors } from "@/constants/theme";
import { useAuth } from "@/features/auth/AuthContext";
import { loadCloudAppData, saveCloudAppData } from "@/lib/cloudAppData";
import { getLifeDate } from "@/lib/date";
import { calculateDailyScore, calculateDailyXp, calculateStreak, calculateTotalXp, getLevel } from "@/lib/scoring";
import { loadAppData, saveAppData } from "@/lib/storage";
import { AppData, AppSettings, DailyRecord, DailyQuestSet, EvaluationCategory, Quest, ScoreKey, ThemeMode } from "@/types/app";

interface AppDataContextValue {
  data: AppData;
  isReady: boolean;
  colors: AppColors;
  effectiveTheme: "light" | "dark";
  lifeDate: string;
  todayRecord: DailyRecord;
  todayQuestSet: DailyQuestSet;
  stats: {
    todayScore: number;
    todayMaxScore: number;
    totalXp: number;
    level: number;
    progressXp: number;
    nextLevelXp: number;
    todayProjectedXp: number;
    projectedTotalXp: number;
    projectedLevel: number;
    projectedProgressXp: number;
    projectedNextLevelXp: number;
    willLevelUpToday: boolean;
    streak: number;
  };
  updateDayStartHour: (hour: AppSettings["dayStartHour"]) => void;
  updateThemeMode: (mode: ThemeMode) => void;
  updateCategoryScore: (categoryId: string, scoreKey: ScoreKey | null) => void;
  updateCategoryNote: (categoryId: string, note: string) => void;
  updateCategoryRecordMeta: (categoryId: string, metadata: NonNullable<DailyRecord["categories"][string]["metadata"]>) => void;
  updateQuestCompletion: (questId: string, completed: boolean) => void;
  saveQuestSet: (lifeDateKey: string, quests: Quest[]) => void;
  addCategory: () => void;
  deleteCategory: (categoryId: string) => void;
  updateCategory: (category: EvaluationCategory) => void;
  moveCategory: (categoryId: string, direction: -1 | 1) => void;
  moveCategoryTo: (categoryId: string, targetIndex: number) => void;
  resetSettings: () => void;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

function createEmptyRecord(lifeDate: string): DailyRecord {
  return {
    lifeDate,
    categories: {},
    questCompletion: {},
    updatedAt: new Date().toISOString()
  };
}

function snapshotCategories(categories: EvaluationCategory[]) {
  return categories
    .filter((category) => category.enabled)
    .sort((a, b) => a.order - b.order)
    .map((category) => ({ ...category, options: { ...category.options } }));
}

function snapshotRecordsForSettingsChange(current: AppData, nextCategories: EvaluationCategory[], activeLifeDate: string) {
  const previousSnapshot = snapshotCategories(current.settings.categories);
  const activeSnapshot = snapshotCategories(nextCategories);
  return Object.fromEntries(
    Object.entries(current.records).map(([key, record]) => [
      key,
      key === activeLifeDate
        ? { ...record, categorySnapshot: activeSnapshot }
        : record.categorySnapshot?.length ? record : { ...record, categorySnapshot: previousSnapshot }
    ])
  );
}

function createEmptyQuestSet(lifeDate: string): DailyQuestSet {
  return {
    lifeDate,
    quests: [],
    updatedAt: new Date().toISOString()
  };
}

function createEmptyAppData(): AppData {
  return {
    settings: DEFAULT_SETTINGS,
    records: {},
    quests: {}
  };
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const { isConfigured, isLoading: isAuthLoading, user } = useAuth();
  const userId = user?.id ?? null;
  const [data, setData] = useState<AppData>(createEmptyAppData());
  const [isReady, setIsReady] = useState(false);
  const [canSaveCloud, setCanSaveCloud] = useState(false);
  const skipNextCloudSave = useRef(true);
  const [lifeDate, setLifeDate] = useState(getLifeDate(new Date(), DEFAULT_SETTINGS.dayStartHour));
  const systemTheme = useColorScheme();
  const effectiveTheme = data.settings.themeMode === "system" ? (systemTheme === "dark" ? "dark" : "light") : data.settings.themeMode;
  const themeColors = effectiveTheme === "dark" ? darkColors : lightColors;

  useEffect(() => {
    if (isConfigured && isAuthLoading) return;

    let cancelled = false;
    setIsReady(false);
    setCanSaveCloud(false);

    Promise.all([
      userId ? loadCloudAppData(userId) : Promise.resolve(null),
      loadAppData()
    ]).then(([cloudData, localData]) => {
      if (cancelled) return;
      const loaded = userId ? cloudData ?? createEmptyAppData() : localData;
      skipNextCloudSave.current = true;
      setData(loaded);
      setLifeDate(getLifeDate(new Date(), loaded.settings.dayStartHour));
      setCanSaveCloud(Boolean(userId));
      setIsReady(true);
    }).catch((error) => {
      console.warn("Failed to load app data", error);
      if (!cancelled) {
        setData(createEmptyAppData());
        setLifeDate(getLifeDate(new Date(), DEFAULT_SETTINGS.dayStartHour));
        setCanSaveCloud(false);
        setIsReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isAuthLoading, isConfigured, userId]);

  useEffect(() => {
    if (!isReady) return;
    saveAppData(data);
    if (userId && canSaveCloud) {
      if (skipNextCloudSave.current) {
        skipNextCloudSave.current = false;
        return;
      }
      saveCloudAppData(userId, data).catch((error) => {
        console.warn("Failed to save cloud app data", error);
      });
    }
  }, [canSaveCloud, data, isReady, userId]);

  useEffect(() => {
    const refreshLifeDate = () => {
      setLifeDate(getLifeDate(new Date(), data.settings.dayStartHour));
    };
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshLifeDate();
    });
    const interval = setInterval(refreshLifeDate, 60_000);
    return () => {
      subscription.remove();
      clearInterval(interval);
    };
  }, [data.settings.dayStartHour]);

  const todayRecord = data.records[lifeDate] ?? createEmptyRecord(lifeDate);
  const todayQuestSet = data.quests[lifeDate] ?? createEmptyQuestSet(lifeDate);

  const updateRecord = useCallback((updater: (record: DailyRecord) => DailyRecord) => {
    setData((current) => {
      const currentRecord = current.records[lifeDate] ?? {
        ...createEmptyRecord(lifeDate),
        categorySnapshot: snapshotCategories(current.settings.categories)
      };
      const nextRecord = updater(currentRecord);
      return {
        ...current,
        records: {
          ...current.records,
          [lifeDate]: { ...nextRecord, updatedAt: new Date().toISOString() }
        }
      };
    });
  }, [lifeDate]);

  const updateDayStartHour = useCallback((hour: AppSettings["dayStartHour"]) => {
    setData((current) => ({
      ...current,
      settings: { ...current.settings, dayStartHour: hour }
    }));
    setLifeDate(getLifeDate(new Date(), hour));
  }, []);

  const updateThemeMode = useCallback((themeMode: ThemeMode) => {
    setData((current) => ({
      ...current,
      settings: { ...current.settings, themeMode }
    }));
  }, []);

  const updateCategoryScore = useCallback((categoryId: string, scoreKey: ScoreKey | null) => {
    updateRecord((record) => ({
      ...record,
      categories: {
        ...record.categories,
        [categoryId]: {
          selectedScoreKey: scoreKey,
          note: record.categories[categoryId]?.note ?? "",
          metadata: record.categories[categoryId]?.metadata
        }
      }
    }));
  }, [updateRecord]);

  const updateCategoryNote = useCallback((categoryId: string, note: string) => {
    updateRecord((record) => ({
      ...record,
      categories: {
        ...record.categories,
        [categoryId]: {
          selectedScoreKey: record.categories[categoryId]?.selectedScoreKey ?? null,
          note,
          metadata: record.categories[categoryId]?.metadata
        }
      }
    }));
  }, [updateRecord]);

  const updateCategoryRecordMeta = useCallback((categoryId: string, metadata: NonNullable<DailyRecord["categories"][string]["metadata"]>) => {
    updateRecord((record) => ({
      ...record,
      categories: {
        ...record.categories,
        [categoryId]: {
          selectedScoreKey: record.categories[categoryId]?.selectedScoreKey ?? null,
          note: record.categories[categoryId]?.note ?? "",
          metadata: {
            ...record.categories[categoryId]?.metadata,
            ...metadata
          }
        }
      }
    }));
  }, [updateRecord]);

  const updateQuestCompletion = useCallback((questId: string, completed: boolean) => {
    updateRecord((record) => ({
      ...record,
      questCompletion: {
        ...record.questCompletion,
        [questId]: completed
      }
    }));
  }, [updateRecord]);

  const saveQuestSet = useCallback((lifeDateKey: string, quests: Quest[]) => {
    const cleaned = quests.filter((quest) => quest.text.trim().length > 0);
    setData((current) => ({
      ...current,
      quests: {
        ...current.quests,
        [lifeDateKey]: {
          lifeDate: lifeDateKey,
          quests: cleaned,
          updatedAt: new Date().toISOString()
        }
      }
    }));
  }, []);

  const addCategory = useCallback(() => {
    setData((current) => {
      const nextOrder = current.settings.categories.length;
      const id = `custom-${Date.now().toString(36)}`;
      const category: EvaluationCategory = {
        id,
        name: "새 항목",
        icon: "apps-outline",
        enabled: true,
        order: nextOrder,
        options: {
          green: { key: "green", score: 2, shortLabel: "좋음" },
          orange: { key: "orange", score: 1, shortLabel: "보통" },
          red: { key: "red", score: 0, shortLabel: "나쁨" }
        }
      };
      return {
        ...current,
        records: snapshotRecordsForSettingsChange(current, [...current.settings.categories, category], lifeDate),
        settings: {
          ...current.settings,
          deletedCategoryIds: (current.settings.deletedCategoryIds ?? []).filter((deletedId) => deletedId !== id),
          categories: [...current.settings.categories, category]
        }
      };
    });
  }, [lifeDate]);

  const deleteCategory = useCallback((categoryId: string) => {
    setData((current) => {
      const defaultIds = new Set(DEFAULT_SETTINGS.categories.map((category) => category.id));
      const nextCategories = current.settings.categories
        .filter((category) => category.id !== categoryId)
        .map((category, order) => ({ ...category, order }));
      return {
        ...current,
        records: snapshotRecordsForSettingsChange(current, nextCategories, lifeDate),
        settings: {
          ...current.settings,
          deletedCategoryIds: defaultIds.has(categoryId)
            ? Array.from(new Set([...(current.settings.deletedCategoryIds ?? []), categoryId]))
            : current.settings.deletedCategoryIds ?? [],
          categories: nextCategories
        }
      };
    });
  }, [lifeDate]);

  const updateCategory = useCallback((category: EvaluationCategory) => {
    setData((current) => {
      const nextCategories = current.settings.categories.map((item) => (item.id === category.id ? category : item));
      return {
        ...current,
        records: snapshotRecordsForSettingsChange(current, nextCategories, lifeDate),
        settings: {
          ...current.settings,
          categories: nextCategories
        }
      };
    });
  }, [lifeDate]);

  const moveCategory = useCallback((categoryId: string, direction: -1 | 1) => {
    setData((current) => {
      const ordered = [...current.settings.categories].sort((a, b) => a.order - b.order);
      const index = ordered.findIndex((category) => category.id === categoryId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= ordered.length) return current;
      const swapped = [...ordered];
      [swapped[index], swapped[target]] = [swapped[target], swapped[index]];
      return {
        ...current,
        records: snapshotRecordsForSettingsChange(current, swapped.map((category, order) => ({ ...category, order })), lifeDate),
        settings: {
          ...current.settings,
          categories: swapped.map((category, order) => ({ ...category, order }))
        }
      };
    });
  }, [lifeDate]);

  const moveCategoryTo = useCallback((categoryId: string, targetIndex: number) => {
    setData((current) => {
      const ordered = [...current.settings.categories].sort((a, b) => a.order - b.order);
      const index = ordered.findIndex((category) => category.id === categoryId);
      const safeTarget = Math.max(0, Math.min(targetIndex, ordered.length - 1));
      if (index < 0 || index === safeTarget) return current;
      const [picked] = ordered.splice(index, 1);
      ordered.splice(safeTarget, 0, picked);
      const nextCategories = ordered.map((category, order) => ({ ...category, order }));
      return {
        ...current,
        records: snapshotRecordsForSettingsChange(current, nextCategories, lifeDate),
        settings: {
          ...current.settings,
          categories: nextCategories
        }
      };
    });
  }, [lifeDate]);

  const resetSettings = useCallback(() => {
    setData((current) => ({
      ...current,
      records: snapshotRecordsForSettingsChange(current, DEFAULT_SETTINGS.categories, lifeDate),
      settings: DEFAULT_SETTINGS
    }));
    setLifeDate(getLifeDate(new Date(), DEFAULT_SETTINGS.dayStartHour));
  }, [lifeDate]);

  const stats = useMemo(() => {
    const totalXp = calculateTotalXp(data.records, data.settings.categories, data.quests, lifeDate);
    const todayProjectedXp = calculateDailyXp(todayRecord, data.settings.categories, todayQuestSet, false);
    const projectedTotalXp = totalXp + todayProjectedXp;
    const levelInfo = getLevel(totalXp);
    const projectedLevelInfo = getLevel(projectedTotalXp);
    const daily = calculateDailyScore(todayRecord, data.settings.categories, false);
    return {
      todayScore: daily.score,
      todayMaxScore: daily.maxScore,
      totalXp,
      ...levelInfo,
      todayProjectedXp,
      projectedTotalXp,
      projectedLevel: projectedLevelInfo.level,
      projectedProgressXp: projectedLevelInfo.progressXp,
      projectedNextLevelXp: projectedLevelInfo.nextLevelXp,
      willLevelUpToday: projectedLevelInfo.level > levelInfo.level,
      streak: calculateStreak(lifeDate, data.records, data.settings.categories)
    };
  }, [data.records, data.quests, data.settings.categories, lifeDate, todayQuestSet, todayRecord]);

  const value = useMemo<AppDataContextValue>(() => ({
    data,
    isReady,
    colors: themeColors,
    effectiveTheme,
    lifeDate,
    todayRecord,
    todayQuestSet,
    stats,
    updateDayStartHour,
    updateThemeMode,
    updateCategoryScore,
    updateCategoryNote,
    updateCategoryRecordMeta,
    updateQuestCompletion,
    saveQuestSet,
    addCategory,
    deleteCategory,
    updateCategory,
    moveCategory,
    moveCategoryTo,
    resetSettings
  }), [
    data,
    isReady,
    themeColors,
    effectiveTheme,
    lifeDate,
    todayRecord,
    todayQuestSet,
    stats,
    updateDayStartHour,
    updateThemeMode,
    updateCategoryScore,
    updateCategoryNote,
    updateCategoryRecordMeta,
    updateQuestCompletion,
    saveQuestSet,
    addCategory,
    deleteCategory,
    updateCategory,
    moveCategory,
    moveCategoryTo,
    resetSettings
  ]);

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error("useAppData must be used inside AppDataProvider");
  }
  return context;
}
