import { TauntTemplate } from "@/features/competitions/types";

export const TAUNT_TEMPLATES: TauntTemplate[] = [
  { id: "chase_soon", category: "chasing", emoji: "🔥", message: "금방 따라잡는다", enabled: true, sort_order: 1 },
  { id: "chase_today", category: "chasing", emoji: "⚡", message: "오늘부터 추격 시작", enabled: true, sort_order: 2 },
  { id: "lead_keep", category: "leading", emoji: "🏆", message: "자리 비워둘 생각 없어", enabled: true, sort_order: 3 },
  { id: "lead_first", category: "leading", emoji: "🔥", message: "오늘도 먼저 간다", enabled: true, sort_order: 4 },
  { id: "tie_start", category: "tie", emoji: "⚔️", message: "진짜 승부는 지금부터", enabled: true, sort_order: 5 },
  { id: "tie_today", category: "tie", emoji: "🔥", message: "오늘이 순위를 가른다", enabled: true, sort_order: 6 },
  { id: "missing_reminder", category: "missing", emoji: "⏰", message: "오늘 기록 잊은 거 아니지?", enabled: true, sort_order: 7 },
  { id: "missing_record", category: "missing", emoji: "✅", message: "기록하고 다시 붙자", enabled: true, sort_order: 8 },
  { id: "respect_today", category: "respect", emoji: "👏", message: "오늘은 인정", enabled: true, sort_order: 9 },
  { id: "respect_tomorrow", category: "respect", emoji: "🔥", message: "내일은 안 진다", enabled: true, sort_order: 10 },
  { id: "reply_wait", category: "reply", emoji: "😏", message: "두고 보자", enabled: true, sort_order: 11 },
  { id: "reply_result", category: "reply", emoji: "🔥", message: "오늘 결과로 말하자", enabled: true, sort_order: 12 }
];
