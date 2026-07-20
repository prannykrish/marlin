import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator, Alert, Image, Linking, Modal, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SpeechBubble } from '@/components/speech-bubble';
import { Label, PrimaryButton, TopBar } from '@/components/ui';
import { photoSrc } from '@/lib/demo-photos';
import { useJob, useStore } from '@/lib/store';
import { colors, font, touch, type } from '@/lib/theme';
import {
  ISSUE_TAGS, READING_SPECS, readingInRange,
  type IssueTag, type PhotoKind, type ReadingSpec,
} from '@/lib/types';

const haptic = {
  tick: () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); },
  success: () => {
    if (Platform.OS !== 'web')
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
};

// ---------- photo tile: tap = capture (staged in demo), long-press = camera ----------

function PhotoTile({ jobId, kind, uri, locked }: { jobId: string; kind: PhotoKind; uri?: string; locked?: boolean }) {
  const capturePhoto = useStore((s) => s.capturePhoto);
  const [busy, setBusy] = useState(false);

  const demoCapture = () => {
    setBusy(true);
    setTimeout(() => {
      capturePhoto(jobId, kind);
      setBusy(false);
      haptic.success();
    }, 450);
  };

  const realCapture = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      demoCapture();
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.5 });
    if (!result.canceled && result.assets[0]) {
      capturePhoto(jobId, kind, result.assets[0].uri);
      haptic.success();
    }
  };

  if (uri) {
    return (
      <Pressable style={styles.photoTile} onPress={demoCapture} disabled={locked || busy}>
        <Image source={{ uri: photoSrc(uri) }} style={styles.photoImg} />
        <View style={styles.photoTag}>
          <Text style={styles.photoTagText}>{kind === 'before' ? 'Before' : 'After'}</Text>
        </View>
        {busy && (
          <View style={styles.photoBusy}>
            <ActivityIndicator color={colors.onAccent} />
          </View>
        )}
      </Pressable>
    );
  }
  return (
    <Pressable
      style={[styles.photoTile, styles.photoEmpty]}
      onPress={demoCapture}
      onLongPress={realCapture}
      disabled={busy}
    >
      {busy ? (
        <ActivityIndicator color={colors.accent} />
      ) : (
        <Text style={styles.photoEmptyText}>{kind === 'before' ? 'Add before photo' : 'Add after photo'}</Text>
      )}
    </Pressable>
  );
}

// ---------- chemical reading stepper ----------

function ReadingRow({ jobId, spec, value, last }: { jobId: string; spec: ReadingSpec; value: number | null; last: boolean }) {
  const setReading = useStore((s) => s.setReading);
  const bump = (dir: 1 | -1) => {
    const next = value == null ? spec.start : Math.max(0, value + dir * spec.step);
    setReading(jobId, spec.kind, Number(next.toFixed(spec.decimals)));
    haptic.tick();
  };
  const ok = value != null && readingInRange(spec.kind, value);
  return (
    <View style={[styles.readingRow, !last && styles.rowBorder]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.readingLabel}>{spec.label}</Text>
        <Text style={styles.readingTarget}>
          {value == null
            ? `target ${spec.min}–${spec.max}${spec.unit ? ` ${spec.unit}` : ''}`
            : ok ? 'in range' : 'outside target, adjusted'}
        </Text>
      </View>
      <Pressable style={styles.stepBtn} onPress={() => bump(-1)} hitSlop={6}>
        <Text style={styles.stepGlyph}>−</Text>
      </Pressable>
      <Text style={[styles.readingValue, value == null && { color: colors.faint, fontSize: 15 }]}>
        {value == null ? '—' : value.toFixed(spec.decimals)}
      </Text>
      <Pressable style={styles.stepBtn} onPress={() => bump(1)} hitSlop={6}>
        <Text style={styles.stepGlyph}>+</Text>
      </Pressable>
    </View>
  );
}

// ---------- flag issue sheet ----------

function FlagIssueModal({ jobId, onClose }: { jobId: string; onClose: () => void }) {
  const flagIssue = useStore((s) => s.flagIssue);
  const capture = useStore((s) => s.capturePhoto);
  const deletePhoto = useStore((s) => s.deletePhoto);
  const job = useJob(jobId);
  const [tag, setTag] = useState<IssueTag | null>(null);
  const [note, setNote] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  const issuePhotoId = job?.photos.find((p) => p.kind === 'issue' && p.uri === photoUri)?.id;
  const cancel = () => {
    if (issuePhotoId) deletePhoto(issuePhotoId);
    onClose();
  };

  return (
    <Modal animationType="slide" transparent onRequestClose={cancel}>
      <View style={styles.scrim}>
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>Flag an issue</Text>
          <Text style={styles.sheetSub}>Snap it, tag it, keep moving. The office takes it from here.</Text>

          <View style={styles.tagWrap}>
            {ISSUE_TAGS.map((t) => (
              <Pressable
                key={t}
                onPress={() => { setTag(t); haptic.tick(); }}
                style={[styles.tagChip, tag === t && styles.tagChipOn]}
              >
                <Text style={[styles.tagChipText, tag === t && { color: colors.onAccent }]}>{t}</Text>
              </Pressable>
            ))}
          </View>

          {photoUri ? (
            <Pressable
              onPress={() => {
                if (issuePhotoId) deletePhoto(issuePhotoId);
                setPhotoUri(null);
              }}
            >
              <Image source={{ uri: photoSrc(photoUri) }} style={styles.issuePhoto} />
              <Text style={styles.issuePhotoHint}>Tap to remove</Text>
            </Pressable>
          ) : (
            <Pressable
              style={[styles.photoTile, styles.photoEmpty, { height: 84, marginTop: 16 }]}
              onPress={() => {
                const uri = capture(jobId, 'issue');
                setPhotoUri(uri);
                haptic.success();
              }}
            >
              <Text style={styles.photoEmptyText}>Add photo</Text>
            </Pressable>
          )}

          <TextInput
            style={styles.noteInput}
            placeholder="Note (optional)"
            placeholderTextColor={colors.faint}
            multiline
            value={note}
            onChangeText={setNote}
          />

          <View style={{ height: 18 }} />
          <PrimaryButton
            label="Save flag"
            disabled={!tag}
            onPress={() => {
              if (!tag) return;
              flagIssue(jobId, tag, note.trim() || `${tag} flagged in the field`, photoUri);
              haptic.success();
              onClose();
            }}
          />
          <Pressable onPress={cancel} style={{ alignSelf: 'center', padding: 14 }}>
            <Text style={{ color: colors.secondary, fontSize: 16 }}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

// ---------- the job screen ----------

export default function JobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const details = useJob(id);
  const toggleTask = useStore((s) => s.toggleTask);
  const startJob = useStore((s) => s.startJob);
  const finishJob = useStore((s) => s.finishJob);
  const [flagOpen, setFlagOpen] = useState(false);

  if (!details) return null;
  const { job, customer, tasks, readings, photos, issues } = details;
  const started = job.status !== 'upcoming';
  const done = job.status === 'done';

  const before = photos.find((p) => p.kind === 'before');
  const after = photos.find((p) => p.kind === 'after');
  const tasksLeft = tasks.filter((t) => !t.done).length;
  const readingsLeft = READING_SPECS.filter(
    (s) => readings.find((r) => r.kind === s.kind)?.value == null
  ).length;

  const missing: string[] = [];
  if (tasksLeft) missing.push(`${tasksLeft} task${tasksLeft > 1 ? 's' : ''}`);
  if (readingsLeft) missing.push(`${readingsLeft} reading${readingsLeft > 1 ? 's' : ''}`);
  if (!after) missing.push('after photo');
  const canFinish = missing.length === 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top']}>
      <TopBar onBack={() => router.back()} />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>{customer.name}</Text>
        <Pressable
          onPress={() =>
            // Apple Maps deep link: opens turn-by-turn directions natively.
            Linking.openURL(`https://maps.apple.com/?daddr=${encodeURIComponent(customer.address + ', Austin, TX')}`)
          }
          hitSlop={8}
        >
          <Text style={styles.address}>{customer.address}, Stop {job.routeOrder === 99 ? '+' : job.routeOrder}</Text>
          <Text style={styles.directions}>Get directions</Text>
        </Pressable>

        {/* access — the "where and what", plain and large */}
        {(customer.gateCode || customer.petNote || customer.notes) && (
          <View style={styles.accessCard}>
            {customer.gateCode ? (
              <View style={styles.gateRow}>
                <Label>Gate code</Label>
                <Text style={styles.gateCode}>{customer.gateCode}</Text>
              </View>
            ) : null}
            {customer.petNote ? <Text style={styles.accessNote}>{customer.petNote}</Text> : null}
            {customer.notes ? <Text style={styles.accessNote}>{customer.notes}</Text> : null}
          </View>
        )}

        {started && !done && (
          <SpeechBubble tail="down" style={{ marginTop: 20 }}>
            {canFinish
              ? 'Everything is done. Tap Finish below and the report writes and emails itself.'
              : 'Big targets, nothing to type. Tick the last items, set the reading, add the after photo.'}
          </SpeechBubble>
        )}

        {!started ? (
          <View style={{ marginTop: 28 }}>
            <PrimaryButton
              label="Start job"
              onPress={() => { startJob(job.id); haptic.success(); }}
              hint="Arrival time is stamped automatically"
            />
          </View>
        ) : (
          <>
            <Label style={styles.section}>Photos</Label>
            <View style={styles.photoRow}>
              <PhotoTile jobId={job.id} kind="before" uri={before?.uri} locked={done} />
              <PhotoTile jobId={job.id} kind="after" uri={after?.uri} locked={done} />
            </View>
            {!done && <Text style={styles.photoTip}>Tap to capture or retake, hold for camera</Text>}

            <Label style={styles.section}>Checklist</Label>
            <View style={styles.card}>
              {tasks.map((t, i) => (
                <Pressable
                  key={t.id}
                  onPress={() => { if (!done) { toggleTask(t.id, !t.done); haptic.tick(); } }}
                  style={[styles.taskRow, i < tasks.length - 1 && styles.rowBorder]}
                >
                  <View style={[styles.check, t.done && styles.checkOn]}>
                    {t.done ? <Text style={styles.checkGlyph}>✓</Text> : null}
                  </View>
                  <Text style={[styles.taskLabel, t.done && styles.taskDone]}>{t.label}</Text>
                </Pressable>
              ))}
            </View>

            <Label style={styles.section}>Water chemistry</Label>
            <View style={styles.card}>
              {READING_SPECS.map((spec, i) => (
                <ReadingRow
                  key={spec.kind}
                  jobId={job.id}
                  spec={spec}
                  value={readings.find((r) => r.kind === spec.kind)?.value ?? null}
                  last={i === READING_SPECS.length - 1}
                />
              ))}
            </View>

            {!done && (
              <Pressable onPress={() => setFlagOpen(true)} style={styles.flagBtn}>
                <Text style={styles.flagBtnText}>Flag an issue</Text>
              </Pressable>
            )}

            {issues.length > 0 && (
              <View style={{ marginTop: 8 }}>
                {issues.map((i) => (
                  <View key={i.id} style={styles.issueRow}>
                    <Text style={styles.issueTag}>{i.tag}</Text>
                    <Text style={styles.issueNote} numberOfLines={2}>{i.note}</Text>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
        <View style={{ height: 130 }} />
      </ScrollView>

      {started && !done && (
        <View style={styles.footer}>
          <PrimaryButton
            label="Finish job"
            disabled={!canFinish}
            hint={canFinish ? 'Report is generated and emailed automatically' : `Remaining: ${missing.join(', ')}`}
            onPress={() => {
              finishJob(job.id);
              haptic.success();
              router.replace({ pathname: '/report/[id]', params: { id: job.id, sent: '1' } });
            }}
          />
        </View>
      )}

      {done && (
        <View style={styles.footer}>
          <PrimaryButton
            label="View customer report"
            onPress={() => router.push({ pathname: '/report/[id]', params: { id: job.id } })}
          />
        </View>
      )}

      {flagOpen && <FlagIssueModal jobId={job.id} onClose={() => setFlagOpen(false)} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 22, paddingTop: 8 },
  title: { fontFamily: font.serif, fontSize: 28, color: colors.ink },
  address: { fontSize: type.small, color: colors.secondary, marginTop: 6 },
  directions: { fontSize: type.small, color: colors.accent, fontWeight: '600', marginTop: 4 },
  accessCard: {
    marginTop: 18, backgroundColor: colors.card, borderRadius: touch.radius,
    borderWidth: 1, borderColor: colors.hairline, padding: 18, gap: 10,
  },
  gateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  gateCode: { fontSize: 28, fontWeight: '600', color: colors.ink, letterSpacing: 4 },
  accessNote: { fontSize: 15, color: colors.ink, lineHeight: 21 },
  section: { marginTop: 30, marginBottom: 10, paddingHorizontal: 2 },
  card: {
    backgroundColor: colors.card, borderRadius: touch.radius,
    borderWidth: 1, borderColor: colors.hairline, paddingHorizontal: 16,
  },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.hairline },
  photoRow: { flexDirection: 'row', gap: 12 },
  photoTile: {
    flex: 1, height: 124, borderRadius: touch.radius, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card,
  },
  photoEmpty: { borderWidth: 1, borderColor: colors.hairline, borderStyle: 'dashed' },
  photoEmptyText: { fontSize: 15, color: colors.secondary },
  photoImg: { width: '100%', height: '100%' },
  photoTag: {
    position: 'absolute', bottom: 8, left: 8,
    backgroundColor: 'rgba(26,29,29,0.72)', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  photoTagText: { color: '#fff', fontSize: 12, fontWeight: '500' },
  photoBusy: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(26,29,29,0.4)', alignItems: 'center', justifyContent: 'center',
  },
  photoTip: { fontSize: 12, color: colors.faint, marginTop: 8, textAlign: 'center' },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: touch.target },
  check: {
    width: 26, height: 26, borderRadius: 13, borderWidth: 1.5,
    borderColor: colors.hairline, alignItems: 'center', justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  checkGlyph: { color: colors.onAccent, fontSize: 14, fontWeight: '700' },
  taskLabel: { fontSize: 17, color: colors.ink, flex: 1 },
  taskDone: { color: colors.faint, textDecorationLine: 'line-through' },
  readingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: touch.target + 8 },
  readingLabel: { fontSize: 16, color: colors.ink, fontWeight: '500' },
  readingTarget: { fontSize: 12, color: colors.secondary, marginTop: 2 },
  stepBtn: {
    width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: colors.hairline,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper,
  },
  stepGlyph: { fontSize: 20, color: colors.ink, lineHeight: 24 },
  readingValue: { fontSize: 20, fontWeight: '600', color: colors.ink, width: 58, textAlign: 'center' },
  flagBtn: {
    marginTop: 30, minHeight: touch.target - 6, borderRadius: touch.radius,
    borderWidth: 1, borderColor: colors.hairline, backgroundColor: colors.card,
    alignItems: 'center', justifyContent: 'center',
  },
  flagBtnText: { fontSize: 16, color: colors.ink, fontWeight: '500' },
  issueRow: {
    marginTop: 10, backgroundColor: colors.accentSoft, borderRadius: 10, padding: 14,
  },
  issueTag: { fontSize: 13, fontWeight: '600', color: colors.accent },
  issueNote: { fontSize: 14, color: colors.secondary, marginTop: 3, lineHeight: 19 },
  footer: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    paddingHorizontal: 22, paddingTop: 12, paddingBottom: 28,
    backgroundColor: colors.paper,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.hairline,
  },
  scrim: { flex: 1, backgroundColor: 'rgba(20,22,22,0.35)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.paper, borderTopLeftRadius: 18, borderTopRightRadius: 18,
    padding: 24, paddingBottom: 36,
  },
  sheetTitle: { fontFamily: font.serif, fontSize: 24, color: colors.ink },
  sheetSub: { fontSize: 14, color: colors.secondary, marginTop: 4 },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 18 },
  tagChip: {
    borderRadius: 999, paddingHorizontal: 16, paddingVertical: 11,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.hairline, minHeight: 44,
  },
  tagChipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  tagChipText: { fontSize: 15, color: colors.ink, fontWeight: '500' },
  issuePhoto: { width: '100%', height: 110, borderRadius: 12, marginTop: 16 },
  issuePhotoHint: { fontSize: 12, color: colors.faint, textAlign: 'center', marginTop: 5 },
  noteInput: {
    backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.hairline,
    minHeight: 68, padding: 14, fontSize: 16, color: colors.ink,
    textAlignVertical: 'top', marginTop: 14,
  },
});
