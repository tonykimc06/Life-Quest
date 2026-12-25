import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { AppIcon } from "@/components/AppIcon";
import { AppColors, radii } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { useAuth } from "@/features/auth/AuthContext";

const lightLogo = require("../../assets/images/gatti_small_logo_transparent.png");
const darkLogo = require("../../assets/images/gatti_small_logo_black_transparent.png");

export default function LoginScreen() {
  const { colors, effectiveTheme } = useAppData();
  const styles = createStyles(colors);
  const { isConfigured, isSigningIn, signInWithGoogle } = useAuth();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.wrap}>
        <View style={styles.brand}>
          <Image
            accessibilityLabel="갓생게임: 갓티"
            resizeMode="contain"
            source={effectiveTheme === "dark" ? darkLogo : lightLogo}
            style={styles.logo}
          />
          <Text style={styles.title}>갓생게임: 갓티</Text>
        </View>
        {!isConfigured ? (
          <View style={styles.warning}>
            <AppIcon name="warning-outline" size={22} color={colors.orange} />
            <Text style={styles.warningText}>Supabase 환경변수가 비어 있습니다. `.env` 설정 후 다시 실행해주세요.</Text>
          </View>
        ) : null}
        <Pressable disabled={!isConfigured || isSigningIn} onPress={signInWithGoogle} style={[styles.googleButton, (!isConfigured || isSigningIn) && styles.disabled]}>
          {isSigningIn ? <ActivityIndicator color={colors.text} /> : <GoogleIcon />}
          <Text style={styles.googleText}>Google로 계속하기</Text>
        </Pressable>
        <Text style={styles.terms}>계속하면 이용약관 및 개인정보 처리방침에 동의하게 됩니다.</Text>
      </View>
    </SafeAreaView>
  );
}

function GoogleIcon() {
  return (
    <Svg height={20} viewBox="0 0 24 24" width={20}>
      <Path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <Path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <Path d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z" fill="#FBBC05" />
      <Path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06L5.84 9.9C6.71 7.3 9.14 5.38 12 5.38z" fill="#EA4335" />
    </Svg>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  safeArea: {
    backgroundColor: colors.background,
    flex: 1
  },
  wrap: {
    flex: 1,
    gap: 24,
    justifyContent: "center",
    padding: 24
  },
  brand: {
    alignItems: "center",
    gap: 10
  },
  logo: {
    height: 72,
    width: 260
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
    lineHeight: 22
  },
  googleButton: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    minHeight: 54
  },
  googleText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900"
  },
  disabled: {
    opacity: 0.5
  },
  warning: {
    alignItems: "center",
    backgroundColor: colors.orangeBg,
    borderColor: colors.orange,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    padding: 12
  },
  warningText: {
    color: colors.text,
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 19
  },
  terms: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center"
  }
});
