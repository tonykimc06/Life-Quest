import { AppIcon } from "@/components/AppIcon";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { EmptyState } from "@/components/EmptyState";
import { ScreenContainer } from "@/components/ScreenContainer";
import { AppColors, radii } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { useAuth } from "@/features/auth/AuthContext";
import {
  CompetitionDetail,
  getCompetitionDailyStatus,
  getCompetitionDetail,
  getCompetitionLeaderboard,
  listTauntTemplates,
  sendCompetitionTaunt
} from "@/features/competitions/api/competitions";
import { CompetitionDailyStatus, CompetitionLeaderboardEntry, TauntTemplate } from "@/features/competitions/types";

export default function CompetitionDetailScreen() {
  const router = useRouter();
  const { competitionId } = useLocalSearchParams<{ competitionId: string }>();
  const { colors, lifeDate } = useAppData();
  const { user } = useAuth();
  const styles = createStyles(colors);
  const [detail, setDetail] = useState<CompetitionDetail | null>(null);
  const [leaderboard, setLeaderboard] = useState<CompetitionLeaderboardEntry[]>([]);
  const [dailyStatus, setDailyStatus] = useState<CompetitionDailyStatus[]>([]);
  const [templates, setTemplates] = useState<TauntTemplate[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const myMember = useMemo(() => detail?.members.find((member) => member.user_id === user?.id), [detail?.members, user?.id]);

  const refresh = useCallback(async () => {
    if (!competitionId) return;
    try {
      setError("");
      setLoading(true);
      const [nextDetail, nextLeaderboard, nextDailyStatus, nextTemplates] = await Promise.all([
        getCompetitionDetail(competitionId),
        getCompetitionLeaderboard(competitionId),
        getCompetitionDailyStatus(competitionId, lifeDate),
        listTauntTemplates()
      ]);
      setDetail(nextDetail);
      setLeaderboard(nextLeaderboard);
      setDailyStatus(nextDailyStatus);
      setTemplates(nextTemplates);
    } catch (err) {
      setError(err instanceof Error ? err.message : "경쟁방을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [competitionId, lifeDate]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function taunt(receiverId: string) {
    if (!competitionId || !templates[0]) {
      Alert.alert("도발 불가", "사용 가능한 도발 템플릿이 없습니다.");
      return;
    }
    try {
      await sendCompetitionTaunt({
        competitionId,
        receiverId,
        templateId: templates[0].id,
        lifeDate
      });
      Alert.alert("전송 완료", "가벼운 도발을 보냈습니다.");
    } catch (err) {
      Alert.alert("전송 실패", err instanceof Error ? err.message : "도발을 보내지 못했습니다.");
    }
  }

  if (loading) {
    return (
      <ScreenContainer>
        <Stack.Screen options={{ headerShown: false }} />
        <Text style={styles.loading}>불러오는 중</Text>
      </ScreenContainer>
    );
  }

  if (error || !detail) {
    return (
      <ScreenContainer>
        <Stack.Screen options={{ headerShown: false }} />
        <EmptyState message={error || "경쟁방을 찾지 못했습니다."} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.top}>
        <Pressable onPress={() => router.back()} style={styles.iconButton}>
          <AppIcon name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <View style={styles.titleWrap}>
          <Text style={styles.title}>{detail.competition.name}</Text>
          <Text style={styles.subtitle}>초대코드 {detail.competition.invite_code}</Text>
        </View>
        <Pressable onPress={refresh} style={styles.iconButton}>
          <AppIcon name="refresh" size={20} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>랭킹</Text>
        {leaderboard.map((entry) => (
          <View key={entry.user_id} style={styles.rankRow}>
            <View style={styles.rankBadge}>
              <Text style={styles.rankText}>{entry.rank}</Text>
            </View>
            <View style={styles.rankMain}>
              <Text style={styles.name}>{entry.display_name}</Text>
              <Text style={styles.meta}>{entry.total_xp}XP · 완료 {entry.completed_days}일 · Green {entry.green_count}</Text>
            </View>
            {entry.user_id !== user?.id && myMember && !myMember.taunts_muted ? (
              <Pressable onPress={() => taunt(entry.user_id)} style={styles.tauntButton}>
                <Text style={styles.tauntText}>도발</Text>
              </Pressable>
            ) : null}
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>오늘 현황</Text>
        {dailyStatus.length ? dailyStatus.map((status) => {
          const member = detail.members.find((item) => item.user_id === status.user_id);
          return (
            <View key={status.user_id} style={styles.statusRow}>
              <Text style={styles.name}>{member?.profile?.display_name ?? "플레이어"}</Text>
              <Text style={[styles.status, status.completed && styles.statusDone]}>
                {status.completed ? "완료" : `${status.recorded_count}/${detail.categories.length}`}
              </Text>
            </View>
          );
        }) : <Text style={styles.meta}>아직 오늘 기록이 없습니다.</Text>}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>평가항목</Text>
        <View style={styles.chipGrid}>
          {detail.categories.map((category) => (
            <Text key={category.id} style={styles.chip}>{category.name}</Text>
          ))}
        </View>
      </View>
    </ScreenContainer>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  loading: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: "800"
  },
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
    color: colors.accent,
    fontSize: 12,
    fontWeight: "900",
    marginTop: 2
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: 10,
    padding: 14
  },
  cardTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900"
  },
  rankRow: {
    alignItems: "center",
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 58,
    paddingTop: 10
  },
  rankBadge: {
    alignItems: "center",
    backgroundColor: colors.accentBg,
    borderRadius: 999,
    height: 34,
    justifyContent: "center",
    width: 34
  },
  rankText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: "900"
  },
  rankMain: {
    flex: 1,
    minWidth: 0
  },
  name: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "900"
  },
  meta: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3
  },
  tauntButton: {
    backgroundColor: colors.orangeBg,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7
  },
  tauntText: {
    color: colors.orange,
    fontSize: 12,
    fontWeight: "900"
  },
  statusRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 36
  },
  status: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "900"
  },
  statusDone: {
    color: colors.green
  },
  chipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7
  },
  chip: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 999,
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
    paddingHorizontal: 10,
    paddingVertical: 6
  }
});
