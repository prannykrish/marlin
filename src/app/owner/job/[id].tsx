import { router, useLocalSearchParams } from 'expo-router';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Hairline, Label, PrimaryButton, TopBar } from '@/components/ui';
import { photoSrc } from '@/lib/demo-photos';
import { fmtDuration, fmtTime } from '@/lib/report-html';
import { useJob } from '@/lib/store';
import { colors, font, type } from '@/lib/theme';
import { READING_SPECS, readingInRange } from '@/lib/types';

// Owner drill-down: where the job stands, or what the customer received.
export default function OwnerJob() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const details = useJob(id);
  if (!details) return null;
  const { job, customer, tech, tasks, readings, photos, issues } = details;
  const done = job.status === 'done';
  const tasksDone = tasks.filter((t) => t.done).length;
  const statusLine =
    job.status === 'done' ? 'Done' :
    job.status === 'in_progress' ? 'In progress' : 'Upcoming';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top']}>
      <TopBar onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 40 }}>
        <Text style={styles.title}>{customer.name}</Text>
        <Text style={styles.sub}>{customer.address}, {tech.name}, {statusLine}</Text>

        <View style={styles.card}>
          <View style={styles.timeRow}>
            {[
              ['Arrived', fmtTime(job.startedAt)],
              ['Finished', fmtTime(job.finishedAt)],
              ['On site', fmtDuration(job.startedAt, job.finishedAt)],
            ].map(([label, value], i) => (
              <View key={label} style={[styles.timeCell, i > 0 && styles.cellDivider]}>
                <Text style={styles.timeLabel}>{label}</Text>
                <Text style={styles.timeValue}>{value}</Text>
              </View>
            ))}
          </View>
          <Hairline />
          <Text style={styles.tasksLine}>Tasks: {tasksDone} of {tasks.length} complete</Text>
        </View>

        {photos.filter((p) => p.kind !== 'issue').length > 0 && (
          <>
            <Label style={styles.section}>Photos</Label>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {photos.filter((p) => p.kind !== 'issue').map((p) => (
                <View key={p.id} style={{ flex: 1 }}>
                  <Image source={{ uri: photoSrc(p.uri) }} style={styles.photo} />
                  <Text style={styles.photoKind}>{p.kind === 'before' ? 'Before' : 'After'}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {readings.some((r) => r.value != null) && (
          <>
            <Label style={styles.section}>Water chemistry</Label>
            <View style={[styles.card, { marginTop: 0, paddingVertical: 4 }]}>
              {READING_SPECS.map((spec, i) => {
                const r = readings.find((x) => x.kind === spec.kind);
                if (!r || r.value == null) return null;
                const ok = readingInRange(spec.kind, r.value);
                return (
                  <View key={spec.kind} style={[styles.chemRow, i < READING_SPECS.length - 1 && styles.rowBorder]}>
                    <Text style={styles.chemLabel}>{spec.label}</Text>
                    <Text style={styles.chemValue}>
                      {r.value.toFixed(spec.decimals)}{spec.unit ? ` ${spec.unit}` : ''}
                      <Text style={styles.chemNote}>{ok ? '' : '  adjusted'}</Text>
                    </Text>
                  </View>
                );
              })}
            </View>
          </>
        )}

        {issues.length > 0 && (
          <>
            <Label style={styles.section}>Flagged</Label>
            {issues.map((i) => (
              <View key={i.id} style={[styles.card, { marginTop: 0, marginBottom: 10 }]}>
                <Text style={styles.issueTag}>{i.tag}, {i.status === 'open' ? 'open' : 'handled'}</Text>
                <Text style={styles.issueNote}>{i.note}</Text>
              </View>
            ))}
          </>
        )}

        <View style={{ marginTop: 30 }}>
          {done ? (
            <PrimaryButton
              label="View customer report"
              onPress={() => router.push({ pathname: '/report/[id]', params: { id: job.id } })}
              hint={`Emailed to ${customer.email}`}
            />
          ) : (
            <Text style={styles.pendingNote}>
              The customer report generates the moment {tech.name.split(' ')[0]} taps Finish.
            </Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: font.serif, fontSize: 28, color: colors.ink },
  sub: { fontSize: type.small, color: colors.secondary, marginTop: 6 },
  card: {
    backgroundColor: colors.card, borderRadius: 14, marginTop: 20,
    borderWidth: 1, borderColor: colors.hairline, padding: 18,
  },
  timeRow: { flexDirection: 'row', paddingBottom: 14 },
  timeCell: { flex: 1, alignItems: 'center' },
  cellDivider: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.hairline },
  timeLabel: { fontSize: 12, color: colors.secondary },
  timeValue: { fontSize: 17, fontWeight: '600', color: colors.ink, marginTop: 4 },
  tasksLine: { fontSize: type.small, color: colors.secondary, paddingTop: 14 },
  section: { marginTop: 28, marginBottom: 10 },
  photo: { width: '100%', height: 110, borderRadius: 12 },
  photoKind: { fontSize: 12, color: colors.faint, marginTop: 6, textAlign: 'center' },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.hairline },
  chemRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 13 },
  chemLabel: { fontSize: 16, color: colors.ink },
  chemValue: { fontSize: 16, fontWeight: '600', color: colors.ink },
  chemNote: { fontSize: 12, color: colors.secondary, fontWeight: '400' },
  issueTag: { fontSize: 13, fontWeight: '600', color: colors.accent },
  issueNote: { fontSize: 14, color: colors.secondary, marginTop: 5, lineHeight: 20 },
  pendingNote: { textAlign: 'center', color: colors.secondary, fontSize: type.small, lineHeight: 20 },
});
