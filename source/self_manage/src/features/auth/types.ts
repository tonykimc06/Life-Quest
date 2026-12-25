export interface Profile {
  id: string;
  email: string | null;
  display_name: string;
  avatar_url: string | null;
  taunts_enabled: boolean;
  created_at: string;
  updated_at: string;
}
