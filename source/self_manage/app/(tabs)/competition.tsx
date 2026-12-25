import { AppIcon } from "@/components/AppIcon";
import { Link, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { ScreenContainer } from "@/components/ScreenContainer";
import { AppColors, radii } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { useAuth } from "@/features/auth/AuthContext";
import { listMyCompetitions } from "@/features/competitions/api/competitions";
import { Competition } from "@/features/competitions/types";

export default function CompetitionScreen() {
  const { colors } = useAppData();
  const { isConfigured, profile, user } = useAuth();
  const styles = createStyles(colors);
  const [competitions, setCompetitions] = useState<(Competition & { member_count: number; role: string })[]>([]);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!isConfigured || !user) return;
    try {
      setError("");
      setCompetitions(await listMyCompetitions());
    } catch (err) {
      setError(err instanceof Error ? err.message : "경쟁방을 불러오지 못했습니다.");
    }
  }, [isConfigured, user]);

  useFocusEffect(useCallback(() => {
    refresh();
  }, [refresh]));

  return (
    <ScreenContainer>
      <PageHeader
        icon="trophy-outline"
        title="경쟁"
        subtitle={`${profile?.display_name ?? "플레이어"}님의 실시간 라이프 랭킹`}
      />

      <View style={styles.actions}>
        <Link href="/competition/create" asChild>
          <Pressable style={styles.primaryButton}>
            <AppIcon name="add-circle" size={18} color={colors.white} />
            <Text style={styles.primaryText}>방 만들기</Text>
          </Pressable>
        </Link>
        <Link href="/competition/join" asChild>
          <Pressable style={styles.secondaryButton}>
            <AppIcon name="enter-outline" size={18} color={colors.accent} />
            <Text style={styles.secondaryText}>초대코드 입장</Text>
          </Pressable>
        </Link>
      </View>

      {!isConfigured ? (
        <EmptyState message=".env에 Supabase URL과 anon key를 넣으면 경쟁 기능이 활성화됩니다." />
      ) : error ? (
        <EmptyState message={error} />
      ) : competitions.length ? (
        <View style={styles.list}>
          {competitions.map((competition) => (
            <Link key={competition.id} href={`/competition/${competition.id}`} asChild>
              <Pressable style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.nameWrap}>
                    <Text style={styles.cardTitle}>{competition.name}</Text>
                    <Text style={styles.meta}>{competition.start_date} ~ {competition.end_date}</Text>
                  </View>
                  <AppIcon name="chevron-forward" size={20} color={colors.textMuted} />
                </View>
                <View style={styles.pillRow}>
                  <Text style={styles.pill}>{competition.status}</Text>
                  <Text style={styles.pill}>{competition.member_count}명</Text>
                  <Text style={styles.pill}>{competition.role === "owner" ? "방장" : "참가자"}</Text>
                </View>
                <Text style={styles.invite}>초대코드 {competition.invite_code}</Text>
              </Pressable>
            </Link>
          ))}
        </View>
      ) : (
        <EmptyState message="아직 참여 중인 경쟁방이 없습니다." />
      )}
    </ScreenContainer>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "900"
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: "700",
    marginTop: 6
  },
  actions: {
    flexDirection: "row",
    gap: 8
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 48
  },
  primaryText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "900"
  },
  secondaryButton: {
    alignItems: "center",
    backgroundColor: colors.accentBg,
    borderColor: colors.accent,
    borderRadius: radii.md,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 48
  },
  secondaryText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: "900"
  },
  list: {
    gap: 10
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: 10,
    padding: 14
  },
  cardTop: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  nameWrap: {
    flex: 1,
    minWidth: 0
  },
  cardTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900"
  },
  meta: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3
  },
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6
  },
  pill: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 999,
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  invite: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: "900"
  }
});
