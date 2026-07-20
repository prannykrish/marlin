import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { showDialog } from '@/components/dialog';
import { SpeechBubble } from '@/components/speech-bubble';
import { Display, GhostButton, Sub, TopBar } from '@/components/ui';
import { useStore } from '@/lib/store';
import { colors, touch, type } from '@/lib/theme';

// The owner's lever on quality: the master checklist every visit must
// complete. Edits apply to every stop that hasn't started yet, so the crew
// sees the change on their very next job.

function TemplateRow({ id, label, last }: { id: string; label: string; last: boolean }) {
  const rename = useStore((s) => s.renameTemplateTask);
  const remove = useStore((s) => s.removeTemplateTask);
  const [text, setText] = useState(label);

  const commit = () => {
    const clean = text.trim();
    if (!clean) {
      setText(label);
      return;
    }
    if (clean !== label) rename(id, clean);
  };

  return (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <TextInput
        style={styles.rowInput}
        value={text}
        onChangeText={setText}
        onEndEditing={commit}
        onSubmitEditing={commit}
        returnKeyType="done"
        selectionColor={colors.accent}
      />
      <Pressable
        hitSlop={12}
        onPress={() =>
          showDialog({
            title: 'Remove this task?',
            message: `"${label}" will disappear from every upcoming stop.`,
            actions: [
              { label: 'Cancel', style: 'cancel' },
              { label: 'Remove', style: 'destructive', onPress: () => remove(id) },
            ],
          })
        }
      >
        <Text style={styles.removeGlyph}>✕</Text>
      </Pressable>
    </View>
  );
}

export default function ChecklistEditor() {
  const templates = useStore((s) => s.templates);
  const addTask = useStore((s) => s.addTemplateTask);
  const [draft, setDraft] = useState('');

  const add = () => {
    const clean = draft.trim();
    if (!clean) return;
    addTask(clean);
    setDraft('');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top']}>
      <TopBar />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.headerBlock}>
          <Display>Checklist</Display>
          <Sub>What every visit must complete. Changes reach the crew on their next stop.</Sub>
        </View>

        <SpeechBubble tail="down" style={styles.bubble}>
          This is Diane's quality lever. Rename a task or add one, then open an
          upcoming stop on the crew side: the checklist already changed.
        </SpeechBubble>

        <View style={styles.card}>
          {templates.map((t, i) => (
            <TemplateRow key={t.id} id={t.id} label={t.label} last={i === templates.length - 1} />
          ))}
        </View>

        <View style={styles.addRow}>
          <TextInput
            style={styles.addInput}
            value={draft}
            onChangeText={setDraft}
            placeholder="Add a task, e.g. Rinse filter cartridge"
            placeholderTextColor={colors.faint}
            onSubmitEditing={add}
            returnKeyType="done"
            selectionColor={colors.accent}
          />
          <GhostButton label="Add" onPress={add} />
        </View>

        <Text style={styles.note}>
          Applies to stops that haven't started. Finished reports keep the
          checklist they were completed with.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  headerBlock: { paddingHorizontal: 22, paddingTop: 14, paddingBottom: 20 },
  bubble: { paddingHorizontal: 22, marginBottom: 18 },
  card: {
    backgroundColor: colors.card, borderRadius: touch.radius, marginHorizontal: 22,
    borderWidth: 1, borderColor: colors.hairline, paddingHorizontal: 16,
  },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: touch.target, gap: 12 },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.hairline },
  rowInput: { flex: 1, fontSize: 16, color: colors.ink, paddingVertical: 14 },
  removeGlyph: { fontSize: 15, color: colors.faint },
  addRow: {
    flexDirection: 'row', gap: 10, paddingHorizontal: 22, marginTop: 16, alignItems: 'center',
  },
  addInput: {
    flex: 1, backgroundColor: colors.card, borderRadius: touch.radius,
    borderWidth: 1, borderColor: colors.hairline, paddingHorizontal: 14,
    minHeight: touch.target - 8, fontSize: 15, color: colors.ink,
  },
  note: {
    fontSize: 12, color: colors.faint, paddingHorizontal: 22, marginTop: 14, lineHeight: 17,
  },
});
