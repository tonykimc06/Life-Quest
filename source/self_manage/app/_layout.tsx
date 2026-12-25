import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { AppDataProvider, useAppData } from "@/context/AppDataContext";
import { AuthProvider, useAuth } from "@/features/auth/AuthContext";

function RootContent() {
  const { colors, isReady } = useAppData();
  const { isConfigured, isLoading, session } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (!isReady || isLoading) return;

    const firstSegment = String(segments[0] ?? "");
    const isAuthRoute = firstSegment === "(auth)" || firstSegment === "auth";
    if (!isConfigured && isAuthRoute) {
      router.replace("/");
      return;
    }
    if (isConfigured && !session && !isAuthRoute) {
      router.replace("/login" as never);
      return;
    }
    if (isConfigured && session && firstSegment === "(auth)") {
      router.replace("/");
    }
  }, [isConfigured, isLoading, isReady, router, segments, session]);

  useEffect(() => {
    if (Platform.OS !== "web") return;

    const previousHtmlBackground = document.documentElement.style.backgroundColor;
    const previousBodyBackground = document.body.style.backgroundColor;
    const previousRootBackground = document.getElementById("root")?.style.backgroundColor;
    let themeColorMeta = document.querySelector("meta[name='theme-color']");
    const createdThemeColorMeta = !themeColorMeta;
    if (!themeColorMeta) {
      themeColorMeta = document.createElement("meta");
      themeColorMeta.setAttribute("name", "theme-color");
      document.head.appendChild(themeColorMeta);
    }
    const previousThemeColor = themeColorMeta.getAttribute("content");

    document.documentElement.style.backgroundColor = colors.background;
    document.body.style.backgroundColor = colors.background;
    document.getElementById("root")?.style.setProperty("background-color", colors.background);
    themeColorMeta.setAttribute("content", colors.background);

    return () => {
      document.documentElement.style.backgroundColor = previousHtmlBackground;
      document.body.style.backgroundColor = previousBodyBackground;
      if (previousRootBackground !== undefined) {
        document.getElementById("root")?.style.setProperty("background-color", previousRootBackground);
      }
      if (createdThemeColorMeta) {
        themeColorMeta.remove();
      } else if (previousThemeColor) {
        themeColorMeta.setAttribute("content", previousThemeColor);
      }
    };
  }, [colors.background]);

  if (!isReady || isLoading) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }
  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
      </Stack>
      <StatusBar backgroundColor={colors.background} style="auto" />
    </>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <AppDataProvider>
        <RootContent />
      </AppDataProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center"
  }
});
