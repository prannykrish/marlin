import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SpeechBubble } from '@/components/speech-bubble';
import { Display, Sub, TopBar } from '@/components/ui';
import { DEMO_TECH_CREW, todayStr } from '@/lib/seed';
import { useStore } from '@/lib/store';
import { colors, DIM, type } from '@/lib/theme';
import type { JobDetails } from '@/lib/types';

function StopRow({ details, last }: { details: JobDetails; last: boolean }) {
  const { job, customer, tasks, issues } = details;
  const done = job.status === 'done';
  const active = job.status === 'in_progress';
  const tasksDone = tasks.filter((t) => t.done).length;
  const flagged = issues.some((i) => i.status === 'open');

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/crew/job/[id]', params: { id: job.id } })}
      style={({ pressed }) => [
        styles.row,
        !last && styles.rowBorder,
        pressed && { opacity: 0.6 },
        done && { opacity: DIM },
      ]}
    >
      {active && <View style={styles.activeBar} />}
      <View style={styles.timeCol}>
        <Text style={styles.time}>{job.window.split('–')[0].trim()}</Text>
        <Text style={styles.timeSub}>{job.window.includes('–') ? `– ${job.window.split('–')[1].trim()}` : ''}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{customer.name}</Text>
        <Text style={styles.detail} numberOfLines={1}>
          {done
            ? 'Done, report sent'
            : active
              ? `In progress, ${tasksDone} of ${tasks.length} tasks`
              : customer.address}
          {flagged ? ', flagged' : ''}
        </Text>
      </View>
      {active && <Text style={styles.continueMark}>Continue</Text>}
    </Pressable>
  );
}

export default function Today() {
  const day = useStore((s) => s.day);
  const stops = day
    .filter((j) => j.tech.id === DEMO_TECH_CREW && j.job.date === todayStr())
    .sort((a, b) => a.job.routeOrder - b.job.routeOrder);
  const doneCount = stops.filter((j) => j.job.status === 'done').length;
  const flagged = stops.filter((j) => j.issues.some((i) => i.status === 'open')).length;
  const dateLabel = new Date().toLocaleDateString([], {
    weekday: 'short', month: 'short', day: 'numeric',
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <TopBar />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.headerBlock}>
          <Display>Today</Display>
          <Sub>{stops.length} stops for Marcus, {dateLabel}</Sub>
        </View>

        {stops.some((s) => s.job.status === 'in_progress') ? (
          <SpeechBubble tail="down" style={styles.bubble}>
            This is what a tech sees: the day in order, gate codes and dog
            warnings included. Marcus is mid-visit at Denise Harper’s. Open it.
          </SpeechBubble>
        ) : (
          <SpeechBubble tail="up" align="right" style={styles.bubble}>
            Harper’s report is already in her inbox. Tap ⇄ above and watch her
            stop turn green on the owner’s board.
          </SpeechBubble>
        )}

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statN}>{doneCount} of {stops.length}</Text>
            <Text style={styles.statLabel}>Stops done</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statN}>{flagged}</Text>
            <Text style={styles.statLabel}>Flagged for the office</Text>
          </View>
        </View>

        <View style={styles.list}>
          {stops.map((s, i) => (
            <StopRow key={s.job.id} details={s} last={i === stops.length - 1} />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  headerBlock: { paddingHorizontal: 22, paddingTop: 14, paddingBottom: 20 },
  bubble: { paddingHorizontal: 22, marginBottom: 18 },
  statsRow: { flexDirection: 'row', gap: 12, paddingHorizontal: 22, marginBottom: 26 },
  statCard: {
    flex: 1, backgroundColor: colors.card, borderRadius: 14,
    borderWidth: 1, borderColor: colors.hairline,
    paddingVertical: 18, paddingHorizontal: 18,
  },
  statN: { fontSize: 26, color: colors.ink, fontWeight: '600', letterSpacing: -0.3 },
  statLabel: { fontSize: type.small, color: colors.secondary, marginTop: 4 },
  list: { paddingHorizontal: 22 },
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 18, gap: 14,
  },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.hairline },
  activeBar: {
    position: 'absolute', left: -22, top: 14, bottom: 14, width: 3,
    backgroundColor: colors.accent, borderRadius: 2,
  },
  timeCol: { width: 82 },
  time: { fontSize: 17, color: colors.ink, fontWeight: '600' },
  timeSub: { fontSize: 13, color: colors.faint, marginTop: 2 },
  name: { fontSize: 17, color: colors.ink, fontWeight: '500' },
  detail: { fontSize: type.small, color: colors.secondary, marginTop: 3 },
  continueMark: { fontSize: type.small, color: colors.accent, fontWeight: '600' },
});
