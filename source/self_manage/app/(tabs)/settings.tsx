import { AppIcon, AppIconName } from "@/components/AppIcon";
import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Animated, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { PageHeader } from "@/components/PageHeader";
import { ScreenContainer } from "@/components/ScreenContainer";
import { DEFAULT_CATEGORIES } from "@/constants/defaults";
import { AppColors, radii } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { useAuth } from "@/features/auth/AuthContext";
import { EvaluationCategory, ThemeMode } from "@/types/app";

const CATEGORY_ROW_HEIGHT = 70;
const THEME_OPTIONS: { label: string; value: ThemeMode }[] = [
  { label: "시스템", value: "system" },
  { label: "라이트", value: "light" },
  { label: "다크", value: "dark" }
];

function formatHour(hour: number) {
  if (hour === 0) return "자정 12시";
  if (hour === 12) return "정오 12시";
  return hour < 12 ? `오전 ${hour}시` : `오후 ${hour - 12}시`;
}

export default function SettingsScreen() {
  const {
    addCategory,
    colors,
    data,
    deleteCategory,
    moveCategoryTo,
    resetSettings,
    updateCategory,
    updateDayStartHour,
    updateThemeMode
  } = useAppData();
  const { isConfigured, profile, signOut, updateProfile, user } = useAuth();
  const styles = createStyles(colors);
  const [editing, setEditing] = useState<EvaluationCategory | null>(null);
  const [displayName, setDisplayName] = useState(profile?.display_name ?? "");
  const [dayStartDraft, setDayStartDraft] = useState(String(data.settings.dayStartHour));
  const [screenScrollEnabled, setScreenScrollEnabled] = useState(true);
  const orderedCategories = [...data.settings.categories].sort((a, b) => a.order - b.order);

  useEffect(() => {
    setDisplayName(profile?.display_name ?? "");
  }, [profile?.display_name]);

  useEffect(() => {
    setDayStartDraft(String(data.settings.dayStartHour));
  }, [data.settings.dayStartHour]);

  function confirmReset() {
    Alert.alert("기본값으로 초기화", "평가항목 기준과 하루 시작 시각을 기본값으로 되돌릴까요?", [
      { text: "취소", style: "cancel" },
      { text: "초기화", style: "destructive", onPress: resetSettings }
    ]);
  }

  function confirmDelete(category: EvaluationCategory) {
    if (!DEFAULT_CATEGORIES.some((item) => item.id === category.id)) {
      deleteCategory(category.id);
      if (editing?.id === category.id) setEditing(null);
      return;
    }
    Alert.alert("평가항목 삭제", `${category.name} 항목을 삭제할까요? 지난 기록에는 기존 항목이 유지됩니다.`, [
      { text: "취소", style: "cancel" },
      { text: "삭제", style: "destructive", onPress: () => {
        deleteCategory(category.id);
      } }
    ]);
  }

  function updateDayStartDraft(value: string) {
    const nextValue = value.replace(/[^0-9]/g, "").slice(0, 2);
    setDayStartDraft(nextValue);
    if (nextValue === "") return;
    const nextHour = Number(nextValue);
    if (nextHour >= 0 && nextHour <= 23) updateDayStartHour(nextHour);
  }

  function restoreDayStartDraft() {
    const nextHour = Number(dayStartDraft);
    if (!Number.isInteger(nextHour) || nextHour < 0 || nextHour > 23) {
      setDayStartDraft(String(data.settings.dayStartHour));
    }
  }

  return (
    <ScreenContainer scrollEnabled={screenScrollEnabled}>
      <PageHeader icon="settings-outline" title="설정" subtitle="하루 기준과 평가 문구를 조정합니다" />

      <View style={styles.card}>
        <Text style={styles.cardTitle}>계정</Text>
        <Text style={styles.accountEmail}>{user?.email ?? (isConfigured ? "로그인 정보 없음" : "Supabase 미설정")}</Text>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>표시 이름</Text>
          <View style={styles.nameRow}>
            <TextInput
              multiline={false}
              onChangeText={setDisplayName}
              placeholder="표시 이름"
              placeholderTextColor="#9AA3AD"
              style={[styles.input, styles.nameInput]}
              value={displayName}
            />
            <Pressable onPress={() => updateProfile({ display_name: displayName.trim() })} style={styles.nameSaveButton}>
              <Text style={styles.nameSaveText}>저장</Text>
            </Pressable>
          </View>
        </View>
        <Pressable onPress={() => signOut()} style={styles.logoutButton}>
          <Text style={styles.logoutText}>로그아웃</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <View style={styles.cardTop}>
          <Text style={styles.cardTitle}>평가항목 관리</Text>
          <View style={styles.cardActions}>
            <Pressable onPress={addCategory} style={styles.addButton}>
              <AppIcon name="add" size={17} color={colors.accent} />
              <Text style={styles.addText}>추가</Text>
            </Pressable>
            <Pressable onPress={confirmReset} style={styles.resetButton}>
              <Text style={styles.resetText}>기본값</Text>
            </Pressable>
          </View>
        </View>
        {orderedCategories.map((category, index) => (
          <CategoryOrderRow
            category={category}
            index={index}
            key={category.id}
            onDelete={confirmDelete}
            onDragStateChange={(isDragging) => setScreenScrollEnabled(!isDragging)}
            onEdit={setEditing}
            onMoveTo={(targetIndex) => moveCategoryTo(category.id, targetIndex)}
            onToggle={(enabled) => updateCategory({ ...category, enabled })}
            total={orderedCategories.length}
          />
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>하루 시작 시각</Text>
        <View style={styles.hourPanel}>
          <View style={styles.hourPreview}>
            <AppIcon name="time-outline" size={20} color={colors.accent} />
            <Text style={styles.hourPreviewText}>{formatHour(data.settings.dayStartHour)}</Text>
          </View>
          <View style={styles.hourInputRow}>
            <TextInput
              keyboardType="number-pad"
              maxLength={2}
              onBlur={restoreDayStartDraft}
              onChangeText={updateDayStartDraft}
              placeholder="0"
              placeholderTextColor="#9AA3AD"
              style={styles.hourInput}
              value={dayStartDraft}
            />
            <Text style={styles.hourUnit}>시부터 새 하루</Text>
          </View>
          <Text style={styles.hourHint}>0~23 사이 숫자로 입력</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>화면 모드</Text>
        <View style={styles.themeGrid}>
          {THEME_OPTIONS.map((option) => {
            const selected = data.settings.themeMode === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => updateThemeMode(option.value)}
                style={[styles.themeButton, selected && styles.themeSelected]}
              >
                <Text style={[styles.themeText, selected && styles.themeTextSelected]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <CategoryEditor
        category={editing}
        onClose={() => setEditing(null)}
        onSave={(category) => {
          updateCategory(category);
          setEditing(null);
        }}
      />
    </ScreenContainer>
  );
}

function CategoryOrderRow({
  category,
  index,
  onDelete,
  onDragStateChange,
  onEdit,
  onMoveTo,
  onToggle,
  total
}: {
  category: EvaluationCategory;
  index: number;
  onDelete: (category: EvaluationCategory) => void;
  onDragStateChange: (isDragging: boolean) => void;
  onEdit: (category: EvaluationCategory) => void;
  onMoveTo: (targetIndex: number) => void;
  onToggle: (enabled: boolean) => void;
  total: number;
}) {
  const { colors } = useAppData();
  const styles = createStyles(colors);
  const dragY = useRef(new Animated.Value(0)).current;
  const [dragging, setDragging] = useState(false);
  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onStartShouldSetPanResponderCapture: () => true,
    onMoveShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponderCapture: () => true,
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    onPanResponderGrant: () => {
      setDragging(true);
      onDragStateChange(true);
      dragY.setValue(0);
    },
    onPanResponderMove: Animated.event([null, { dy: dragY }], { useNativeDriver: false }),
    onPanResponderRelease: (_, gesture) => {
      const offset = Math.round(gesture.dy / CATEGORY_ROW_HEIGHT);
      const targetIndex = Math.max(0, Math.min(total - 1, index + offset));
      setDragging(false);
      onDragStateChange(false);
      Animated.spring(dragY, { toValue: 0, useNativeDriver: false }).start();
      if (targetIndex !== index) onMoveTo(targetIndex);
    },
    onPanResponderTerminate: () => {
      setDragging(false);
      onDragStateChange(false);
      Animated.spring(dragY, { toValue: 0, useNativeDriver: false }).start();
    }
  }), [dragY, index, onDragStateChange, onMoveTo, total]);
  return (
    <Animated.View style={[styles.categoryRow, dragging && styles.categoryRowDragging, { transform: [{ translateY: dragY }] }]}>
      <View {...panResponder.panHandlers} style={styles.dragHandle}>
        <AppIcon name="reorder-three" size={26} color={dragging ? colors.accent : colors.textMuted} />
      </View>
      <View style={styles.categoryMain}>
        <Text style={styles.categoryOrder}>{index + 1}</Text>
        <AppIcon name={category.icon as AppIconName} size={21} color={colors.accent} />
        <View style={styles.categoryTextWrap}>
          <Text ellipsizeMode="tail" numberOfLines={1} style={styles.categoryName}>{category.name}</Text>
          <Text ellipsizeMode="tail" numberOfLines={1} style={styles.categoryDesc}>
            {category.options.green.shortLabel} / {category.options.orange.shortLabel} / {category.options.red.shortLabel}
          </Text>
        </View>
      </View>
      <View style={styles.switchWrap}>
        <Switch
          onValueChange={onToggle}
          value={category.enabled}
          trackColor={{ false: colors.border, true: colors.accentBg }}
          thumbColor={category.enabled ? colors.accent : colors.white}
        />
      </View>
      <Pressable onPress={() => onEdit(category)} style={styles.smallIcon}>
        <AppIcon name="create-outline" size={20} color={colors.text} />
      </Pressable>
      <Pressable onPress={() => onDelete(category)} style={styles.smallIcon}>
        <AppIcon name="trash-outline" size={20} color={colors.red} />
      </Pressable>
    </Animated.View>
  );
}

function CategoryEditor({
  category,
  onClose,
  onSave
}: {
  category: EvaluationCategory | null;
  onClose: () => void;
  onSave: (category: EvaluationCategory) => void;
}) {
  const { colors } = useAppData();
  const styles = createStyles(colors);
  const [draft, setDraft] = useState<EvaluationCategory | null>(category);

  useEffect(() => {
    setDraft(category);
  }, [category]);

  if (!draft) return null;

  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible={Boolean(category)}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalBackdrop}>
        <View style={styles.modalCard}>
          <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
            <View style={styles.cardTop}>
              <Text style={styles.cardTitle}>항목 편집</Text>
              <Pressable onPress={onClose} style={styles.smallIcon}>
                <AppIcon name="close" size={22} color={colors.text} />
              </Pressable>
            </View>
            <Field label="항목 이름" value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} />
            <Field
              label="부가 설명"
              value={draft.description ?? ""}
              onChangeText={(description) => setDraft({ ...draft, description })}
            />
            <Field
              label="Green 기준"
              value={draft.options.green.shortLabel}
              onChangeText={(shortLabel) => setDraft({ ...draft, options: { ...draft.options, green: { ...draft.options.green, shortLabel } } })}
            />
            <Field
              label="Orange 기준"
              value={draft.options.orange.shortLabel}
              onChangeText={(shortLabel) => setDraft({ ...draft, options: { ...draft.options, orange: { ...draft.options.orange, shortLabel } } })}
            />
            <Field
              label="Red 기준"
              value={draft.options.red.shortLabel}
              onChangeText={(shortLabel) => setDraft({ ...draft, options: { ...draft.options, red: { ...draft.options.red, shortLabel } } })}
            />
            <View style={styles.editorSwitch}>
              <Text style={styles.fieldLabel}>활성화</Text>
              <Switch
                onValueChange={(enabled) => setDraft({ ...draft, enabled })}
                value={draft.enabled}
                trackColor={{ false: colors.border, true: colors.accentBg }}
                thumbColor={draft.enabled ? colors.accent : colors.white}
              />
            </View>
            <Pressable onPress={() => onSave(draft)} style={styles.saveButton}>
              <Text style={styles.saveText}>저장</Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Field({ label, value, onChangeText }: { label: string; value: string; onChangeText: (value: string) => void }) {
  const { colors } = useAppData();
  const styles = createStyles(colors);
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        multiline={false}
        onChangeText={onChangeText}
        placeholder={label}
        placeholderTextColor="#9AA3AD"
        style={[styles.input, styles.editorInput]}
        value={value}
      />
    </View>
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
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    gap: 12,
    padding: 14
  },
  cardTop: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10
  },
  cardActions: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10
  },
  cardTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "900"
  },
  themeGrid: {
    flexDirection: "row",
    gap: 8
  },
  themeButton: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    flex: 1,
    minHeight: 44,
    justifyContent: "center"
  },
  themeSelected: {
    backgroundColor: colors.accentBg,
    borderColor: colors.accent,
    borderWidth: 2
  },
  themeText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: "900"
  },
  themeTextSelected: {
    color: colors.accent
  },
  hourPanel: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: 10,
    padding: 12
  },
  hourPreview: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  hourPreviewText: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "900"
  },
  hourInputRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10
  },
  hourInput: {
    backgroundColor: colors.surface,
    borderColor: colors.accent,
    borderRadius: radii.md,
    borderWidth: 1,
    color: colors.text,
    fontSize: 20,
    fontWeight: "900",
    minHeight: 48,
    textAlign: "center",
    width: 74
  },
  hourUnit: {
    color: colors.text,
    flex: 1,
    fontSize: 15,
    fontWeight: "900"
  },
  hourHint: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700"
  },
  resetButton: {
    justifyContent: "center",
    minHeight: 44
  },
  addButton: {
    alignItems: "center",
    flexDirection: "row",
    gap: 3,
    minHeight: 44
  },
  addText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: "900"
  },
  resetText: {
    color: colors.red,
    fontSize: 14,
    fontWeight: "900"
  },
  categoryRow: {
    alignItems: "center",
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 5,
    height: CATEGORY_ROW_HEIGHT,
    justifyContent: "center",
    paddingHorizontal: 4,
    paddingVertical: 0
  },
  categoryRowDragging: {
    backgroundColor: colors.accentBg,
    borderColor: colors.accent,
    borderRadius: radii.md,
    borderTopColor: colors.accent,
    borderWidth: 1,
    elevation: 4,
    opacity: 0.96,
    paddingVertical: 0,
    zIndex: 10
  },
  dragHandle: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    height: 52,
    justifyContent: "center",
    width: 38
  },
  categoryMain: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: 7,
    minWidth: 0
  },
  categoryOrder: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "900",
    includeFontPadding: false,
    lineHeight: 16,
    textAlign: "center",
    width: 20
  },
  categoryTextWrap: {
    flex: 1,
    justifyContent: "center",
    minWidth: 0,
    overflow: "hidden"
  },
  categoryName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
    includeFontPadding: false,
    lineHeight: 19
  },
  categoryDesc: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
    includeFontPadding: false,
    lineHeight: 16,
    marginTop: 3
  },
  switchWrap: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    width: 56
  },
  smallIcon: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    width: 34
  },
  modalBackdrop: {
    backgroundColor: colors.overlay,
    flex: 1,
    justifyContent: "flex-end"
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: "88%",
    overflow: "hidden"
  },
  modalContent: {
    gap: 12,
    padding: 18,
    paddingBottom: 34
  },
  field: {
    gap: 6
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "900"
  },
  input: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    color: colors.text,
    fontSize: 15,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingBottom: 0,
    paddingTop: 0,
    textAlignVertical: "center"
  },
  editorInput: {
    height: 48,
    lineHeight: 20
  },
  nameInput: {
    flex: 1,
    maxHeight: 50,
    minHeight: 46,
    paddingBottom: 0,
    paddingTop: 0,
    textAlignVertical: "center"
  },
  accountEmail: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "800"
  },
  nameRow: {
    flexDirection: "row",
    gap: 8
  },
  nameSaveButton: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    flexDirection: "row",
    gap: 5,
    justifyContent: "center",
    minHeight: 46,
    paddingHorizontal: 12,
    minWidth: 84
  },
  nameSaveButtonDone: {
    backgroundColor: colors.accentBg,
    borderColor: colors.accent,
    borderWidth: 2
  },
  nameSaveButtonPressed: {
    opacity: 0.72,
    transform: [{ scale: 0.98 }]
  },
  nameSaveText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: "900"
  },
  nameSaveTextDone: {
    color: colors.accent
  },
  logoutButton: {
    alignItems: "center",
    backgroundColor: colors.redBg,
    borderRadius: radii.md,
    justifyContent: "center",
    minHeight: 46
  },
  logoutText: {
    color: colors.red,
    fontSize: 14,
    fontWeight: "900"
  },
  editorSwitch: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 48
  },
  saveButton: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    justifyContent: "center",
    minHeight: 50
  },
  saveText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "900"
  }
});
