import { AppIcon, AppIconName } from "@/components/AppIcon";
import { useEffect, useState } from "react";
import { Pressable, StyleProp, StyleSheet, Text, TextInput, View, ViewStyle } from "react-native";
import { AppColors, radii } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { DailyCategoryRecord, EvaluationCategory, ScoreKey } from "@/types/app";
import { ScoreSelector } from "@/components/ScoreSelector";

export function EvaluationCard({
  category,
  record,
  onSelect,
  onNoteChange,
  compact = false,
  hiddenNoteTexts = [],
  showNote = true,
  style
}: {
  category: EvaluationCategory;
  record?: DailyCategoryRecord;
  onSelect: (score: ScoreKey | null) => void;
  onNoteChange: (note: string) => void;
  compact?: boolean;
  hiddenNoteTexts?: string[];
  showNote?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useAppData();
  const styles = createStyles(colors);
  const [noteOpen, setNoteOpen] = useState(false);
  const note = hiddenNoteTexts.some((text) => record?.note?.includes(text)) ? "" : record?.note ?? "";
  const [noteDraft, setNoteDraft] = useState(note);

  useEffect(() => {
    setNoteDraft(note);
  }, [note]);

  return (
    <View style={[styles.card, compact && styles.cardCompact, style]}>
      <View style={styles.header}>
        <View style={[styles.iconBox, compact && styles.iconBoxCompact]}>
          <AppIcon name={category.icon as AppIconName} size={compact ? 17 : 21} color={colors.accent} />
        </View>
        <View style={styles.titleWrap}>
          <View style={styles.titleLine}>
            <Text style={[styles.title, compact && styles.titleCompact]}>{category.name}</Text>
            {category.description && compact ? (
              <Text style={styles.descriptionInline}>{category.description}</Text>
            ) : null}
          </View>
          {category.description && !compact ? <Text style={styles.description}>{category.description}</Text> : null}
        </View>
        {showNote && note && compact ? <AppIcon name="chatbox" size={15} color={colors.textMuted} /> : null}
      </View>
      <ScoreSelector category={category} selected={record?.selectedScoreKey ?? null} onSelect={onSelect} compact={compact} />
      {showNote ? (
        <>
          <Pressable onPress={() => setNoteOpen((value) => !value)} style={[styles.noteButton, compact && styles.noteButtonCompact]}>
            <AppIcon name={noteOpen ? "chatbox" : "chatbox-outline"} size={17} color={colors.textMuted} />
            <Text style={styles.noteButtonText}>{note ? "메모 수정" : "메모 추가"}</Text>
          </Pressable>
          {noteOpen ? (
            <View style={[styles.noteEditor, compact && styles.noteEditorCompact]}>
              <TextInput
                multiline
                onChangeText={setNoteDraft}
                placeholder="짧게 기록하기"
                placeholderTextColor="#9AA3AD"
                style={[styles.input, compact && styles.inputCompact]}
                value={noteDraft}
              />
              <Pressable
                onPress={() => {
                  onNoteChange(noteDraft);
                  setNoteOpen(false);
                }}
                style={styles.confirmButton}
              >
                <Text style={styles.confirmText}>확인</Text>
              </Pressable>
            </View>
          ) : note ? (
            <Text style={styles.notePreview}>{note}</Text>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    gap: 13,
    padding: 14,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.04,
    shadowRadius: 10
  },
  cardCompact: {
    borderRadius: radii.md,
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    shadowOpacity: 0
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10
  },
  iconBox: {
    alignItems: "center",
    backgroundColor: colors.accentBg,
    borderRadius: 12,
    height: 40,
    justifyContent: "center",
    width: 40
  },
  iconBoxCompact: {
    borderRadius: 9,
    height: 30,
    width: 30
  },
  titleWrap: {
    flex: 1
  },
  titleLine: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5,
    minWidth: 0
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900"
  },
  titleCompact: {
    fontSize: 13
  },
  description: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2
  },
  descriptionInline: {
    color: colors.textMuted,
    flex: 1,
    fontSize: 8,
    fontWeight: "700",
    lineHeight: 10
  },
  state: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800"
  },
  noteButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 4
  },
  noteButtonCompact: {
    minHeight: 28
  },
  noteButtonText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800"
  },
  noteEditor: {
    alignItems: "stretch",
    flexDirection: "row",
    gap: 8
  },
  noteEditorCompact: {
    gap: 6
  },
  input: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    color: colors.text,
    flex: 1,
    fontSize: 14,
    minHeight: 76,
    padding: 12,
    textAlignVertical: "top"
  },
  inputCompact: {
    fontSize: 12,
    minHeight: 46,
    padding: 8
  },
  confirmButton: {
    alignItems: "center",
    alignSelf: "stretch",
    backgroundColor: colors.accent,
    borderRadius: radii.sm,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 10
  },
  confirmText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "900"
  },
  notePreview: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600"
  }
});
