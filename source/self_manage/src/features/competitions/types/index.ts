import { ScoreKey } from "@/types/app";

export type CompetitionStatus = "draft" | "active" | "finished" | "cancelled";
export type CompetitionRole = "owner" | "member";

export interface Competition {
  id: string;
  owner_id: string;
  name: string;
  invite_code: string;
  status: CompetitionStatus;
  start_date: string;
  end_date: string;
  day_start_hour: number;
  max_members: number;
  fair_mode_enabled: boolean;
  show_quest_progress: boolean;
  created_at: string;
  updated_at: string;
}

export interface CompetitionMember {
  id: string;
  competition_id: string;
  user_id: string;
  role: CompetitionRole;
  joined_at: string;
  left_at: string | null;
  taunts_muted: boolean;
  profile?: {
    display_name: string;
    avatar_url: string | null;
  };
}

export interface CompetitionCategory {
  id: string;
  competition_id: string;
  category_key: string;
  name: string;
  icon: string;
  description: string | null;
  sort_order: number;
  green_label: string;
  orange_label: string;
  red_label: string;
}

export interface CompetitionDailyRecord {
  id: string;
  competition_id: string;
  user_id: string;
  life_date: string;
  category_id: string;
  score_key: ScoreKey;
  score: 0 | 1 | 2;
  recorded_at: string;
  updated_at: string;
  locked_at: string | null;
}

export interface CompetitionLeaderboardEntry {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  rank: number;
  total_xp: number;
  total_score: number;
  max_score: number;
  green_count: number;
  completed_days: number;
}

export interface CompetitionDailyStatus {
  user_id: string;
  life_date: string;
  total_score: number;
  max_score: number;
  green_count: number;
  recorded_count: number;
  completed: boolean;
  can_view_detail: boolean;
}

export interface TauntTemplate {
  id: string;
  category: string;
  emoji: string;
  message: string;
  enabled: boolean;
  sort_order: number;
}

export interface CompetitionTaunt {
  id: string;
  competition_id: string;
  sender_id: string;
  receiver_id: string;
  template_id: string;
  message_snapshot: string;
  life_date: string;
  reply_to_taunt_id: string | null;
  created_at: string;
  read_at: string | null;
}

export interface CompetitionEvent {
  id: string;
  competition_id: string;
  actor_id: string | null;
  event_type: string;
  message: string;
  created_at: string;
}

export interface PendingCompetitionSync {
  id: string;
  user_id: string;
  competition_id: string;
  life_date: string;
  category_key: string;
  score_key: ScoreKey;
  retry_count: number;
  created_at: string;
}

export interface CreateCompetitionInput {
  name: string;
  startDate: string;
  endDate: string;
  dayStartHour: number;
  maxMembers: number;
  fairModeEnabled: boolean;
  showQuestProgress: boolean;
  categories: {
    categoryKey: string;
    name: string;
    icon: string;
    description?: string | null;
    sortOrder: number;
    greenLabel: string;
    orangeLabel: string;
    redLabel: string;
  }[];
}
