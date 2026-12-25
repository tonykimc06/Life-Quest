import * as AuthSession from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import { Session, User } from "@supabase/supabase-js";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Alert, Platform } from "react-native";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { Profile } from "@/features/auth/types";

WebBrowser.maybeCompleteAuthSession();

interface AuthContextValue {
  isConfigured: boolean;
  isLoading: boolean;
  isSigningIn: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (input: Partial<Pick<Profile, "display_name" | "taunts_enabled">>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function makeFallbackName(userId: string) {
  const suffix = userId.replace(/\D/g, "").slice(-4).padStart(4, "0");
  return `플레이어 ${suffix}`;
}

function profileFromUser(user: User): Partial<Profile> {
  const meta = user.user_metadata ?? {};
  return {
    id: user.id,
    email: user.email ?? null,
    display_name: String(meta.full_name ?? meta.name ?? "").trim() || makeFallbackName(user.id),
    avatar_url: typeof meta.avatar_url === "string" ? meta.avatar_url : null,
    taunts_enabled: true
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const user = session?.user ?? null;

  const ensureProfile = useCallback(async (activeUser: User) => {
    if (!supabase) return null;
    const defaults = profileFromUser(activeUser);
    const existing = await supabase
      .from("profiles")
      .select("id,email,display_name,avatar_url,taunts_enabled,created_at,updated_at")
      .eq("id", activeUser.id)
      .maybeSingle();
    if (existing.error) throw existing.error;
    if (existing.data) {
      setProfile(existing.data as Profile);
      return existing.data as Profile;
    }

    const { data, error } = await supabase
      .from("profiles")
      .insert(defaults)
      .select("id,email,display_name,avatar_url,taunts_enabled,created_at,updated_at")
      .single();
    if (error) throw error;
    setProfile(data as Profile);
    return data as Profile;
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!supabase || !user) {
      setProfile(null);
      return;
    }
    const { data, error } = await supabase
      .from("profiles")
      .select("id,email,display_name,avatar_url,taunts_enabled,created_at,updated_at")
      .eq("id", user.id)
      .single();
    if (error) {
      await ensureProfile(user);
      return;
    }
    setProfile(data as Profile);
  }, [ensureProfile, user]);

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session ?? null);
      if (data.session?.user) {
        try {
          await ensureProfile(data.session.user);
        } catch (error) {
          console.warn("Failed to ensure profile", error);
        }
      }
      setIsLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        ensureProfile(nextSession.user).catch((error) => console.warn("Failed to ensure profile", error));
      } else {
        setProfile(null);
      }
    });

    return () => subscription.subscription.unsubscribe();
  }, [ensureProfile]);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return;
    setIsSigningIn(true);
    try {
      const redirectTo = Platform.OS === "web" && typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback`
        : AuthSession.makeRedirectUri({
            native: "lifequest://auth/callback",
            path: "auth/callback"
          });
      console.log("Supabase OAuth redirect URL:", redirectTo);
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          skipBrowserRedirect: Platform.OS !== "web",
          queryParams: {
            access_type: "offline",
            prompt: "select_account"
          }
        }
      });
      if (error) throw error;
      if (Platform.OS === "web") {
        if (!data.url) throw new Error("Google OAuth URL was not returned");
        window.location.assign(data.url);
        return;
      }
      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type !== "success") return;

      const parsed = new URL(result.url);
      const code = parsed.searchParams.get("code");
      if (!code) throw new Error("OAuth callback did not include a code");
      const { data: exchanged, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
      if (exchangeError) {
        const { data: sessionData } = await supabase.auth.getSession();
        if (!sessionData.session) throw exchangeError;
        setSession(sessionData.session);
        await ensureProfile(sessionData.session.user);
        return;
      }
      if (exchanged.session) {
        setSession(exchanged.session);
        await ensureProfile(exchanged.session.user);
      }
    } catch (error) {
      console.warn("Google sign-in failed", error);
      Alert.alert("로그인 실패", "Google 로그인을 완료하지 못했습니다. 네트워크와 설정을 확인해주세요.");
    } finally {
      setIsSigningIn(false);
    }
  }, [ensureProfile]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      Alert.alert("로그아웃 실패", "잠시 후 다시 시도해주세요.");
    }
  }, []);

  const updateProfile = useCallback(async (input: Partial<Pick<Profile, "display_name" | "taunts_enabled">>) => {
    if (!supabase || !user) return;
    const payload: Partial<Pick<Profile, "display_name" | "taunts_enabled">> & { updated_at: string } = {
      updated_at: new Date().toISOString()
    };
    if (input.display_name !== undefined) {
      payload.display_name = input.display_name.trim() || makeFallbackName(user.id);
    }
    if (input.taunts_enabled !== undefined) {
      payload.taunts_enabled = input.taunts_enabled;
    }
    const { data, error } = await supabase
      .from("profiles")
      .update(payload)
      .eq("id", user.id)
      .select("id,email,display_name,avatar_url,taunts_enabled,created_at,updated_at")
      .single();
    if (error) throw error;
    setProfile(data as Profile);
  }, [user]);

  const value = useMemo<AuthContextValue>(() => ({
    isConfigured: isSupabaseConfigured,
    isLoading,
    isSigningIn,
    session,
    user,
    profile,
    signInWithGoogle,
    signOut,
    refreshProfile,
    updateProfile
  }), [isLoading, isSigningIn, profile, refreshProfile, session, signInWithGoogle, signOut, updateProfile, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
