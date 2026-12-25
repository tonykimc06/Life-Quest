import { AppData } from "@/types/app";
import { normalizeAppData } from "@/lib/storage";
import { supabase } from "@/lib/supabase";

const SHARED_DATA_KEY = "main";

interface SharedAppDataRow {
  app_data: Partial<AppData>;
}

export async function loadSharedAppData() {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("shared_app_data")
    .select("app_data")
    .eq("key", SHARED_DATA_KEY)
    .maybeSingle<SharedAppDataRow>();

  if (error) throw error;
  return data?.app_data ? normalizeAppData(data.app_data) : null;
}

export async function saveSharedAppData(appData: AppData) {
  if (!supabase) return;
  const { error } = await supabase
    .from("shared_app_data")
    .upsert({
      key: SHARED_DATA_KEY,
      app_data: appData
    });

  if (error) throw error;
}
