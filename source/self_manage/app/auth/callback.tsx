import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useAppData } from "@/context/AppDataContext";
import { supabase } from "@/lib/supabase";

export default function AuthCallback() {
  const { colors } = useAppData();
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string; error?: string; error_description?: string }>();

  useEffect(() => {
    let cancelled = false;

    async function finishSignIn() {
      try {
        if (params.error) {
          console.warn("OAuth callback error", params.error, params.error_description);
          return;
        }
        const code = typeof params.code === "string" ? params.code : null;
        if (code && supabase) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        }
      } catch (error) {
        console.warn("Failed to exchange OAuth callback code", error);
      } finally {
        if (!cancelled) router.replace("/");
      }
    }

    finishSignIn();
    return () => {
      cancelled = true;
    };
  }, [params.code, params.error, params.error_description, router]);

  return (
    <View style={[styles.wrap, { backgroundColor: colors.background }]}>
      <ActivityIndicator color={colors.accent} size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center"
  }
});
