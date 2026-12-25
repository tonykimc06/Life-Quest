import { requireSupabase } from "@/lib/supabase";
import {
  Competition,
  CompetitionCategory,
  CompetitionDailyStatus,
  CompetitionLeaderboardEntry,
  CompetitionMember,
  CompetitionTaunt,
  CreateCompetitionInput,
  TauntTemplate
} from "@/features/competitions/types";
import { ScoreKey } from "@/types/app";

export interface CompetitionDetail {
  competition: Competition;
  categories: CompetitionCategory[];
  members: CompetitionMember[];
}

export async function listMyCompetitions() {
  const { data, error } = await requireSupabase()
    .from("competition_member_summary")
    .select("*")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return data as (Competition & { role: string; member_count: number })[];
}

export async function createCompetition(input: CreateCompetitionInput) {
  const { data, error } = await requireSupabase().rpc("create_competition_with_categories", {
    p_name: input.name.trim(),
    p_start_date: input.startDate,
    p_end_date: input.endDate,
    p_day_start_hour: input.dayStartHour,
    p_max_members: input.maxMembers,
    p_fair_mode_enabled: input.fairModeEnabled,
    p_show_quest_progress: input.showQuestProgress,
    p_categories: input.categories
  });
  if (error) throw error;
  return data as Competition;
}

export async function previewCompetitionByInviteCode(inviteCode: string) {
  const { data, error } = await requireSupabase().rpc("preview_competition_by_invite_code", {
    p_invite_code: inviteCode
  });
  if (error) throw error;
  return data as Competition & { member_count: number };
}

export async function joinCompetitionByInviteCode(inviteCode: string) {
  const { data, error } = await requireSupabase().rpc("join_competition_by_invite_code", {
    p_invite_code: inviteCode
  });
  if (error) throw error;
  return data as Competition;
}

export async function getCompetitionDetail(competitionId: string): Promise<CompetitionDetail> {
  const client = requireSupabase();
  const [{ data: competition, error: competitionError }, { data: categories, error: categoriesError }, { data: members, error: membersError }] =
    await Promise.all([
      client.from("competitions").select("*").eq("id", competitionId).single(),
      client.from("competition_categories").select("*").eq("competition_id", competitionId).order("sort_order"),
      client.from("competition_members").select("*, profile:profiles(display_name, avatar_url)").eq("competition_id", competitionId).is("left_at", null)
    ]);
  if (competitionError) throw competitionError;
  if (categoriesError) throw categoriesError;
  if (membersError) throw membersError;
  return {
    competition: competition as Competition,
    categories: categories as CompetitionCategory[],
    members: members as CompetitionMember[]
  };
}

export async function getCompetitionLeaderboard(competitionId: string) {
  const { data, error } = await requireSupabase().rpc("get_competition_leaderboard", {
    p_competition_id: competitionId
  });
  if (error) throw error;
  return data as CompetitionLeaderboardEntry[];
}

export async function getCompetitionDailyStatus(competitionId: string, lifeDate: string) {
  const { data, error } = await requireSupabase().rpc("get_competition_daily_status", {
    p_competition_id: competitionId,
    p_life_date: lifeDate
  });
  if (error) throw error;
  return data as CompetitionDailyStatus[];
}

export async function upsertCompetitionRecord(input: {
  competitionId: string;
  lifeDate: string;
  categoryKey: string;
  scoreKey: ScoreKey;
}) {
  const { data, error } = await requireSupabase().rpc("upsert_competition_record", {
    p_competition_id: input.competitionId,
    p_life_date: input.lifeDate,
    p_category_key: input.categoryKey,
    p_score_key: input.scoreKey
  });
  if (error) throw error;
  return data;
}

export async function listTauntTemplates() {
  const { data, error } = await requireSupabase()
    .from("taunt_templates")
    .select("*")
    .eq("enabled", true)
    .order("sort_order");
  if (error) throw error;
  return data as TauntTemplate[];
}

export async function listCompetitionTaunts(competitionId: string) {
  const { data, error } = await requireSupabase()
    .from("competition_taunts")
    .select("*")
    .eq("competition_id", competitionId)
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) throw error;
  return data as CompetitionTaunt[];
}

export async function sendCompetitionTaunt(input: {
  competitionId: string;
  receiverId: string;
  templateId: string;
  lifeDate: string;
  replyToTauntId?: string | null;
}) {
  const { data, error } = await requireSupabase().rpc("send_competition_taunt", {
    p_competition_id: input.competitionId,
    p_receiver_id: input.receiverId,
    p_template_id: input.templateId,
    p_life_date: input.lifeDate,
    p_reply_to_taunt_id: input.replyToTauntId ?? null
  });
  if (error) throw error;
  return data as CompetitionTaunt;
}

export async function markTauntRead(tauntId: string) {
  const { error } = await requireSupabase()
    .from("competition_taunts")
    .update({ read_at: new Date().toISOString() })
    .eq("id", tauntId);
  if (error) throw error;
}
