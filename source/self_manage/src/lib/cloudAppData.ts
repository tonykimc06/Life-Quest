import { AppData } from "@/types/app";
import { normalizeAppData } from "@/lib/storage";
import { supabase } from "@/lib/supabase";

interface UserAppDataRow {
  app_data: Partial<AppData>;
  updated_at: string;
}

export async function loadCloudAppData(userId: string) {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("user_app_data")
    .select("app_data,updated_at")
    .eq("user_id", userId)
    .maybeSingle<UserAppDataRow>();

  if (error) throw error;
  return data?.app_data ? normalizeAppData(data.app_data) : null;
}

export async function saveCloudAppData(userId: string, appData: AppData) {
  if (!supabase) return;
  const { error } = await supabase
    .from("user_app_data")
    .upsert({
      user_id: userId,
      app_data: appData,
      updated_at: new Date().toISOString()
    });

  if (error) throw error;
}
