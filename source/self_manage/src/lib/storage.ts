import AsyncStorage from "@react-native-async-storage/async-storage";
import { DEFAULT_SETTINGS } from "@/constants/defaults";
import { SEEDED_APP_DATA } from "@/constants/seedAppData";
import { AppData, AppSettings, DailyQuestSet, DailyRecord } from "@/types/app";

const STORAGE_KEY = "lifeQuest:v1";

const defaultData: AppData = SEEDED_APP_DATA;

function normalizeDayStartHour(hour: number | undefined) {
  return typeof hour === "number" && Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : DEFAULT_SETTINGS.dayStartHour;
}

function mergeSettings(value: Partial<AppSettings> | undefined): AppSettings {
  const incoming = value ?? {};
  const incomingCategories = (incoming.categories ?? []).map((category) => (
    category.id === "study" ? { ...category, id: "quest", name: "퀘스트", icon: "flag-outline" } : category
  ));
  const incomingById = new Map(incomingCategories.map((category) => [category.id, category]));
  const deletedCategoryIds = incoming.deletedCategoryIds ?? [];
  const defaultIds = new Set(DEFAULT_SETTINGS.categories.map((category) => category.id));
  const categories = DEFAULT_SETTINGS.categories.filter((base) => !deletedCategoryIds.includes(base.id)).map((base) => {
    const saved = incomingById.get(base.id);
    const defaultOrder = DEFAULT_SETTINGS.categories.findIndex((category) => category.id === base.id);
    const migrateDefault = (current: string | undefined, previousDefaultsById: Record<string, string[]>, nextDefault: string) => {
      const previousDefaults = previousDefaultsById[base.id] ?? [];
      if (!current || previousDefaults.includes(current)) return nextDefault;
      return current;
    };
    const shouldClearDescription =
      (saved?.id === "exercise" && Boolean(saved.description?.includes("오운완 사진 인증"))) ||
      (saved?.id === "dopamine" && Boolean(saved.description?.includes("iOS 스크린타임 자동화 권한 필요")));
    const savedDescription = shouldClearDescription
      ? undefined
      : (saved?.id === "skin" && (
          saved.description === "아침·밤 세안 · 선크림 · 베개 수건" ||
          saved.description === "물 1.5L, 세안2회, 선크림, 배게 수건" ||
          saved.description === "물 1.5L, 세안2회, 양치2회, 선크림, 배게 수건" ||
          saved.description === "물 1.5L, 세안2회, 양치2회, 선크림, 배게, 영양제"
        )) ||
          (saved?.id === "dopamine" && !saved.description)
        ? base.description
        : saved?.description;
    const savedName = saved?.id === "finance" && saved.name === "재정" ? base.name : saved?.name;
    const savedOptions = saved?.options;
    const greenLabel = migrateDefault(savedOptions?.green?.shortLabel, {
      relationship: ["좋은 상호작용", "위트있는 행동"],
      quest: ["목표·몰입·해결", "몰입·해결", "완료 100%"],
      study: ["목표·몰입·해결", "몰입·해결"],
      sleep: ["7시간 30분 이하", "7시간 이하"],
      meal: ["3끼 + 추가", "3끼+"],
      finance: ["식사·버스만", "식사·버스"],
      dopamine: ["적절", "1시간 이하"]
    }, base.options.green.shortLabel);
    const orangeLabel = migrateDefault(savedOptions?.orange?.shortLabel, {
      sleep: ["8시간 30분 이하", "9시간 이하"],
      quest: ["과제 수행", "과제 일부수행", "일부 수행", "완료 50%+"],
      study: ["과제 수행", "과제 일부수행", "일부 수행"],
      skin: ["1개 빠짐"],
      dopamine: ["초과", "3시간 이하"]
    }, base.options.orange.shortLabel);
    const redLabel = migrateDefault(savedOptions?.red?.shortLabel, {
      sleep: ["8시간 30분 초과", "9시간 초과"],
      quest: ["완료 50%↓", "수행 안 함"],
      meal: ["2끼 이하"],
      finance: ["택시", "택시,인뽑 등", "택시.인뽑", "택시·인뽑"],
      relationship: ["회피·오버", "비호감 행동"],
      skin: ["2개+ 빠짐"],
      dopamine: ["과잉", "3시간 초과"]
    }, base.options.red.shortLabel);
    return {
      ...base,
      ...saved,
      order: defaultOrder,
      name: savedName ?? base.name,
      description: savedDescription ?? base.description,
      options: {
        green: { ...base.options.green, ...savedOptions?.green, shortLabel: greenLabel ?? base.options.green.shortLabel },
        orange: { ...base.options.orange, ...savedOptions?.orange, shortLabel: orangeLabel ?? base.options.orange.shortLabel },
        red: { ...base.options.red, ...savedOptions?.red, shortLabel: redLabel ?? base.options.red.shortLabel }
      }
    };
  });
  const customCategories = incomingCategories
    .filter((category) => !defaultIds.has(category.id) && !deletedCategoryIds.includes(category.id))
    .map((category, fallbackOrder) => ({
      ...category,
      icon: category.icon || "apps-outline",
      order: category.order ?? categories.length + fallbackOrder,
      options: {
        green: { key: "green" as const, score: 2 as const, shortLabel: category.options?.green?.shortLabel ?? "좋음" },
        orange: { key: "orange" as const, score: 1 as const, shortLabel: category.options?.orange?.shortLabel ?? "보통" },
        red: { key: "red" as const, score: 0 as const, shortLabel: category.options?.red?.shortLabel ?? "나쁨" }
      }
    }));

  return {
    dayStartHour: normalizeDayStartHour(incoming.dayStartHour),
    themeMode: incoming.themeMode ?? DEFAULT_SETTINGS.themeMode,
    categories: [...categories, ...customCategories].map((category, order) => ({ ...category, order })),
    deletedCategoryIds
  };
}

function mergeRecord(record: DailyRecord): DailyRecord {
  const categories = { ...(record.categories ?? {}) };
  if (categories.study && !categories.quest) {
    categories.quest = categories.study;
  }
  delete categories.study;
  return {
    lifeDate: record.lifeDate,
    categories,
    categorySnapshot: record.categorySnapshot,
    questCompletion: record.questCompletion ?? {},
    updatedAt: record.updatedAt ?? new Date().toISOString()
  };
}

function mergeQuestSet(questSet: DailyQuestSet): DailyQuestSet {
  return {
    lifeDate: questSet.lifeDate,
    quests: questSet.quests ?? [],
    updatedAt: questSet.updatedAt ?? new Date().toISOString()
  };
}

export function hasMeaningfulAppData(data: Partial<AppData> | AppData | null | undefined) {
  return Boolean(
    data &&
    (Object.keys(data.records ?? {}).length > 0 || Object.keys(data.quests ?? {}).length > 0)
  );
}

export function getAppDataRecordCount(data: Partial<AppData> | AppData | null | undefined) {
  return Object.keys(data?.records ?? {}).length;
}

export function getAppDataStorageKey(email: string | null | undefined) {
  const normalizedEmail = email?.trim().toLowerCase();
  return `${STORAGE_KEY}:account:${encodeURIComponent(normalizedEmail ?? "guest")}`;
}

function getBackupKey(storageKey: string) {
  return `${storageKey}:backup`;
}

function getLastGoodKey(storageKey: string) {
  return `${storageKey}:lastGood`;
}

function getAccountStorageKey(email: string) {
  return `${STORAGE_KEY}:account:${encodeURIComponent(email)}`;
}

function getRecoveryKeys(storageKey: string) {
  const keys = [storageKey, getLastGoodKey(storageKey), getBackupKey(storageKey)];
  if (storageKey === STORAGE_KEY) {
    const guestKey = getAccountStorageKey("guest");
    keys.push(
      guestKey,
      getLastGoodKey(guestKey),
      getBackupKey(guestKey)
    );
  }
  return Array.from(new Set(keys));
}

function parseAppData(raw: string): AppData {
  const parsed = JSON.parse(raw) as Partial<AppData>;
  return normalizeAppData(parsed);
}

export function normalizeAppData(parsed: Partial<AppData>): AppData {
  const records = Object.fromEntries(
    Object.entries(parsed.records ?? {}).map(([key, record]) => [key, mergeRecord(record as DailyRecord)])
  );
  const quests = Object.fromEntries(
    Object.entries(parsed.quests ?? {}).map(([key, questSet]) => [key, mergeQuestSet(questSet as DailyQuestSet)])
  );

  return {
    settings: mergeSettings(parsed.settings),
    records,
    quests
  };
}

export async function loadAppData(storageKey = STORAGE_KEY): Promise<AppData> {
  let primaryData: AppData | null = null;
  let bestRecoveredData: AppData | null = null;
  const recoveryKeys = getRecoveryKeys(storageKey);

  for (const key of recoveryKeys) {
    try {
      const raw = await AsyncStorage.getItem(key);
      if (!raw) continue;
      const data = parseAppData(raw);
      if (key === storageKey) {
        primaryData = data;
      }
      if (hasMeaningfulAppData(data) && (!bestRecoveredData || Object.keys(data.records).length > Object.keys(bestRecoveredData.records).length)) {
        bestRecoveredData = data;
      }
    } catch (error) {
      console.warn(`Failed to load app data from ${key}`, error);
    }
  }

  if (bestRecoveredData) {
    if (!primaryData || !hasMeaningfulAppData(primaryData) || Object.keys(bestRecoveredData.records).length > Object.keys(primaryData.records).length) {
      await saveAppData(bestRecoveredData, storageKey);
      return bestRecoveredData;
    }
  }

  return primaryData ?? defaultData;
}

export async function saveAppData(data: AppData, storageKey = STORAGE_KEY) {
  try {
    const currentRaw = await AsyncStorage.getItem(storageKey);
    const currentData = currentRaw ? parseAppData(currentRaw) : null;

    if (hasMeaningfulAppData(currentData) && !hasMeaningfulAppData(data)) {
      console.warn("Skipped saving empty app data over existing records");
      return;
    }

    if (currentRaw && hasMeaningfulAppData(currentData)) {
      await AsyncStorage.setItem(getBackupKey(storageKey), currentRaw);
    }

    const nextRaw = JSON.stringify(data);
    await AsyncStorage.setItem(storageKey, nextRaw);
    if (hasMeaningfulAppData(data)) {
      await AsyncStorage.setItem(getLastGoodKey(storageKey), nextRaw);
    }
  } catch (error) {
    console.warn("Failed to save app data", error);
  }
}
