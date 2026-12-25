import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ExpoCrypto from "expo-crypto";
import { AppState } from "react-native";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

function installExpoWebCrypto() {
  const target = globalThis as typeof globalThis & { crypto?: Crypto };
  if (!target.crypto) {
    Object.defineProperty(target, "crypto", {
      configurable: true,
      value: {}
    });
  }

  if (!target.crypto.getRandomValues) {
    Object.defineProperty(target.crypto, "getRandomValues", {
      configurable: true,
      value: ExpoCrypto.getRandomValues
    });
  }

  if (!target.crypto.subtle) {
    Object.defineProperty(target.crypto, "subtle", {
      configurable: true,
      value: {
        digest: (algorithm: AlgorithmIdentifier, data: BufferSource) =>
          ExpoCrypto.digest(algorithm as ExpoCrypto.CryptoDigestAlgorithm, data)
      }
    });
  }
}

installExpoWebCrypto();

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        flowType: "pkce"
      },
      realtime: {
        params: {
          eventsPerSecond: 5
        }
      }
    })
  : null;

if (supabase) {
  AppState.addEventListener("change", (state) => {
    if (state === "active") {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}

export function requireSupabase() {
  if (!supabase) {
    throw new Error("Supabase environment variables are missing");
  }
  return supabase;
}
