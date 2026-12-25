import { ReactNode } from "react";
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppColors } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";

const lightLogo = require("../../assets/images/gatti_small_logo_transparent.png");
const darkLogo = require("../../assets/images/gatti_small_logo_black_transparent.png");

export function ScreenContainer({ children, scrollEnabled = true }: { children: ReactNode; scrollEnabled?: boolean }) {
  const { colors, effectiveTheme } = useAppData();
  const styles = createStyles(colors);
  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.keyboard}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" scrollEnabled={scrollEnabled}>
          <View style={styles.logoBar}>
            <Image
              accessibilityLabel="갓생게임: gatti"
              resizeMode="contain"
              source={effectiveTheme === "dark" ? darkLogo : lightLogo}
              style={styles.logo}
            />
            <Text style={styles.logoSubtitle}>갓생게임</Text>
          </View>
          {children}
          <View style={styles.bottomGap} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background
  },
  keyboard: {
    flex: 1
  },
  content: {
    padding: 12,
    gap: 10
  },
  logoBar: {
    alignItems: "center",
    gap: 2,
    justifyContent: "center",
    minHeight: 58
  },
  logo: {
    height: 32,
    width: 148
  },
  logoSubtitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0
  },
  bottomGap: {
    height: 12
  }
});
