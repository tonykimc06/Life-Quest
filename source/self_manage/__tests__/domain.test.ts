import test from "node:test";
import assert from "node:assert/strict";
import { addDays, getLifeDate } from "../src/lib/date";
import { calculateDailyXp, calculateTotalXp, getLevel } from "../src/lib/scoring";
import { assertFairModeDate } from "../src/features/competitions/utils/fairMode";
import { rankWithTies } from "../src/features/competitions/utils/ranking";
import { canSendTaunt, formatTaunt } from "../src/features/competitions/utils/taunts";
import { normalizeInviteCode, validateInviteCode } from "../src/features/competitions/utils/validation";
import { mergePendingSync } from "../src/storage/competitionSyncQueueCore";
import { EvaluationCategory } from "../src/types/app";

const categories: EvaluationCategory[] = [
  {
    id: "study",
    name: "학업",
    icon: "book-outline",
    enabled: true,
    order: 0,
    options: {
      green: { key: "green", score: 2, shortLabel: "몰입" },
      orange: { key: "orange", score: 1, shortLabel: "일부" },
      red: { key: "red", score: 0, shortLabel: "미수행" }
    }
  },
  {
    id: "sleep",
    name: "수면",
    icon: "moon-outline",
    enabled: true,
    order: 1,
    options: {
      green: { key: "green", score: 2, shortLabel: "7시간 이하" },
      orange: { key: "orange", score: 1, shortLabel: "9시간 이하" },
      red: { key: "red", score: 0, shortLabel: "9시간 초과" }
    }
  }
];

test("life date rolls back before configured day start", () => {
  assert.equal(getLifeDate(new Date(2026, 6, 23, 1, 30), 2), "2026-07-22");
  assert.equal(addDays("2026-07-22", 1), "2026-07-23");
});

test("daily XP is normalized to 100 plus quest bonus", () => {
  const record = {
    lifeDate: "2026-07-23",
    updatedAt: "",
    categories: {
      study: { selectedScoreKey: "green" as const, note: "" },
      sleep: { selectedScoreKey: "orange" as const, note: "" }
    },
    questCompletion: { q1: true, q2: false }
  };
  const quests = { lifeDate: "2026-07-23", updatedAt: "", quests: [{ id: "q1", text: "A" }, { id: "q2", text: "B" }] };
  assert.equal(calculateDailyXp(record, categories, quests), 80);
});

test("past record category snapshot preserves original scoring after category changes", () => {
  const record = {
    lifeDate: "2026-07-23",
    updatedAt: "",
    categorySnapshot: categories,
    categories: {
      study: { selectedScoreKey: "green" as const, note: "" },
      sleep: { selectedScoreKey: "green" as const, note: "" }
    },
    questCompletion: {}
  };
  const changedCategories = [categories[0]];
  assert.equal(calculateDailyXp(record, changedCategories), 100);
});

test("total XP excludes the active life date until day boundary", () => {
  const records = {
    "2026-07-22": {
      lifeDate: "2026-07-22",
      updatedAt: "",
      categorySnapshot: categories,
      categories: {
        study: { selectedScoreKey: "green" as const, note: "" },
        sleep: { selectedScoreKey: "green" as const, note: "" }
      },
      questCompletion: {}
    },
    "2026-07-23": {
      lifeDate: "2026-07-23",
      updatedAt: "",
      categories: {
        study: { selectedScoreKey: "green" as const, note: "" },
        sleep: { selectedScoreKey: "green" as const, note: "" }
      },
      questCompletion: {}
    }
  };
  assert.equal(calculateTotalXp(records, categories, {}, "2026-07-23"), 100);
});

test("level curve starts at 100XP and grows by 50XP", () => {
  assert.deepEqual(getLevel(99), { level: 1, progressXp: 99, nextLevelXp: 100 });
  assert.deepEqual(getLevel(100), { level: 2, progressXp: 0, nextLevelXp: 150 });
  assert.deepEqual(getLevel(260), { level: 3, progressXp: 10, nextLevelXp: 200 });
});

test("ranking keeps ties", () => {
  const ranked = rankWithTies([
    { user_id: "b", total_xp: 50, completed_days: 1 },
    { user_id: "a", total_xp: 100, completed_days: 2 },
    { user_id: "c", total_xp: 100, completed_days: 2 }
  ]);
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[1].rank, 1);
  assert.equal(ranked[2].rank, 3);
});

test("fair mode rejects locked dates", () => {
  assert.throws(() => assertFairModeDate("2026-07-22", 2, new Date(2026, 6, 23, 2, 0)));
});

test("taunt and invite helpers are bounded", () => {
  assert.equal(canSendTaunt(2, true, true), true);
  assert.equal(canSendTaunt(3, true, true), false);
  assert.equal(formatTaunt("{sender}->{target}", "나", "친구"), "나->친구");
  assert.equal(normalizeInviteCode(" ab-12 cd "), "AB12CD");
  assert.equal(validateInviteCode("AB12CD"), null);
});

test("pending sync queue keeps latest category selection", () => {
  const first = {
    id: "1",
    user_id: "u1",
    competition_id: "c1",
    life_date: "2026-07-23",
    category_key: "study",
    score_key: "orange" as const,
    retry_count: 0,
    created_at: ""
  };
  const next = { ...first, score_key: "green" as const };
  assert.deepEqual(mergePendingSync([first], next), [next]);
});
