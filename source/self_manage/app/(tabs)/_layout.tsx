import { AppIcon } from "@/components/AppIcon";
import { Tabs } from "expo-router";
import { useAppData } from "@/context/AppDataContext";

const icons = {
  index: "today-outline",
  history: "calendar-outline",
  quests: "flag-outline",
  competition: "trophy-outline",
  settings: "settings-outline"
} as const;

export default function TabLayout() {
  const { colors } = useAppData();
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.accent as string,
        tabBarInactiveTintColor: colors.textMuted as string,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 86,
          paddingBottom: 22,
          paddingTop: 8
        },
        tabBarIcon: ({ color, size }) => (
          <AppIcon name={icons[route.name as keyof typeof icons]} size={size} color={color} />
        )
      })}
    >
      <Tabs.Screen name="index" options={{ title: "오늘" }} />
      <Tabs.Screen name="history" options={{ title: "기록" }} />
      <Tabs.Screen name="quests" options={{ title: "퀘스트" }} />
      <Tabs.Screen name="competition" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ title: "설정" }} />
    </Tabs>
  );
}
