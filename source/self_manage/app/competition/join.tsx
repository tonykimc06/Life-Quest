import { AppIcon } from "@/components/AppIcon";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { ScreenContainer } from "@/components/ScreenContainer";
import { AppColors, radii } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { joinCompetitionByInviteCode, previewCompetitionByInviteCode } from "@/features/competitions/api/competitions";
import { Competition } from "@/features/competitions/types";
import { normalizeInviteCode, validateInviteCode } from "@/features/competitions/utils/validation";

export default function JoinCompetitionScreen() {
  const router = useRouter();
  const { colors } = useAppData();
  const styles = createStyles(colors);
  const [code, setCode] = useState("");
  const [preview, setPreview] = useState<(Competition & { member_count: number }) | null>(null);
  const [loading, setLoading] = useState(false);

  async function search() {
    const normalized = normalizeInviteCode(code);
    const validation = validateInviteCode(normalized);
    if (validation) {
      Alert.alert("확인", validation);
      return;
    }
    try {
      setLoading(true);
      setPreview(await previewCompetitionByInviteCode(normalized));
    } catch (err) {
      Alert.alert("검색 실패", err instanceof Error ? err.message : "방을 찾지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }

  async function join() {
    if (!preview) return;
    let competitionId: string | null = null;
    try {
      setLoading(true);
      const competition = await joinCompetitionByInviteCode(preview.invite_code);
      competitionId = competition.id;
    } catch (err) {
      console.warn("Failed to join competition", err);
      Alert.alert("입장 실패", err instanceof Error ? err.message : "경쟁방에 입장하지 못했습니다.");
    } finally {
      setLoading(false);
    }
    if (competitionId) {
      router.push(`/competition/${competitionId}`);
    }
  }

  return (
    <ScreenContainer>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.top}>
        <Pressable onPress={() => router.back()} style={styles.iconButton}>
          <AppIcon name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <View style={styles.titleWrap}>
          <Text style={styles.title}>초대코드 입장</Text>
          <Text style={styles.subtitle}>공유받은 코드로 경쟁방에 참여합니다</Text>
        </View>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>초대코드</Text>
        <View style={styles.inputRow}>
          <TextInput
            autoCapitalize="characters"
            onChangeText={(value) => {
              setCode(value);
              setPreview(null);
            }}
            placeholder="ABC123"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            value={code}
          />
          <Pressable onPress={search} disabled={loading} style={styles.searchButton}>
            <Text style={styles.searchText}>확인</Text>
          </Pressable>
        </View>
      </View>
      {preview ? (
        <View style={styles.card}>
          <Text style={styles.roomName}>{preview.name}</Text>
          <Text style={styles.meta}>{preview.start_date} ~ {preview.end_date} · {preview.member_count}/{preview.max_members}명</Text>
          <Pressable onPress={join} disabled={loading} style={styles.joinButton}>
            <Text style={styles.joinText}>입장하기</Text>
          </Pressable>
        </View>
      ) : null}
    </ScreenContainer>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  top: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    minHeight: 48
  },
  iconButton: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 44
  },
  titleWrap: {
    flex: 1,
    minWidth: 0
  },
  title: {
    color: colors.text,
    fontSize: 21,
    fontWeight: "900"
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 2
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: 12,
    padding: 14
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "900"
  },
  inputRow: {
    flexDirection: "row",
    gap: 8
  },
  input: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    color: colors.text,
    flex: 1,
    fontSize: 18,
    fontWeight: "900",
    minHeight: 50,
    paddingHorizontal: 12
  },
  searchButton: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    justifyContent: "center",
    minHeight: 50,
    paddingHorizontal: 16
  },
  searchText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "900"
  },
  roomName: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "900"
  },
  meta: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700"
  },
  joinButton: {
    alignItems: "center",
    backgroundColor: colors.accentBg,
    borderColor: colors.accent,
    borderRadius: radii.md,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 48
  },
  joinText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: "900"
  }
});
