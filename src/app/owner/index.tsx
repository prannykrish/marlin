import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SpeechBubble } from '@/components/speech-bubble';
import { Display, Sub, TopBar } from '@/components/ui';
import { fmtTime } from '@/lib/report-html';
import { todayStr } from '@/lib/seed';
import { useStore } from '@/lib/store';
import { colors, DIM, font, type } from '@/lib/theme';
import type { JobDetails } from '@/lib/types';

// The owner's whole day at a glance. Quiet rows; the accent marks what's
// happening right now, everything finished fades back.

function JobRow({ d, last }: { d: JobDetails; last: boolean }) {
  const { job, customer, tasks, issues } = d;
  const done = job.status === 'done';
  const active = job.status === 'in_progress';
  const flagged = issues.some((i) => i.status === 'open');
  const tasksDone = tasks.filter((t) => t.done).length;
  const sub = done
    ? `Finished ${fmtTime(job.finishedAt)}, report sent`
    : active
      ? `On site since ${fmtTime(job.startedAt)}, ${tasksDone} of ${tasks.length} tasks`
      : job.window;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/owner/job/[id]', params: { id: job.id } })}
      style={({ pressed }) => [
        styles.jobRow,
        !last && styles.rowBorder,
        pressed && { opacity: 0.6 },
        done && { opacity: DIM },
      ]}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.jobName}>
          {customer.name}
          {flagged ? <Text style={styles.flagMark}>  flagged</Text> : null}
        </Text>
        <Text style={styles.jobSub}>{sub}</Text>
      </View>
      {active && <View style={styles.activeDot} />}
    </Pressable>
  );
}

export default function DayBoard() {
  const day = useStore((s) => s.day);
  const today = day.filter((d) => d.job.date === todayStr());
  const techs = [...new Map(today.map((d) => [d.tech.id, d.tech])).values()];

  const doneN = today.filter((d) => d.job.status === 'done').length;
  const activeN = today.filter((d) => d.job.status === 'in_progress').length;
  const flaggedN = today.filter((d) => d.issues.some((i) => i.status === 'open')).length;
  const leftN = today.filter((d) => d.job.status === 'upcoming').length;

  const dateLabel = new Date().toLocaleDateString([], {
    weekday: 'short', month: 'short', day: 'numeric',
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top']}>
      <TopBar />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.headerBlock}>
          <Display>The board</Display>
          <Sub>{techs.length} routes, {today.length} stops, {dateLabel}</Sub>
        </View>

        <SpeechBubble tail="down" style={styles.bubble}>
          Diane’s whole day in one glance, no phone calls. Every finish and
          flag lands here live. Check the Issues tab below next.
        </SpeechBubble>

        <View style={styles.statStrip}>
          {[
            [doneN, 'Done'], [activeN, 'On site'], [flaggedN, 'Flagged'], [leftN, 'Ahead'],
          ].map(([n, label], i) => (
            <View key={label} style={[styles.statCell, i > 0 && styles.statDivider]}>
              <Text style={styles.statN}>{n}</Text>
              <Text style={styles.statLabel}>{label}</Text>
            </View>
          ))}
        </View>

        {techs.map((tech) => {
          const jobs = today
            .filter((d) => d.tech.id === tech.id)
            .sort((a, b) => a.job.routeOrder - b.job.routeOrder);
          const techDone = jobs.filter((d) => d.job.status === 'done').length;
          return (
            <View key={tech.id} style={styles.route}>
              <View style={styles.routeHeader}>
                <Text style={styles.techName}>{tech.name}</Text>
                <Text style={styles.techProgress}>{techDone} of {jobs.length}</Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${(techDone / Math.max(1, jobs.length)) * 100}%` }]} />
              </View>
              <View style={styles.routeCard}>
                {jobs.map((d, i) => <JobRow key={d.job.id} d={d} last={i === jobs.length - 1} />)}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  headerBlock: { paddingHorizontal: 22, paddingTop: 14, paddingBottom: 20 },
  bubble: { paddingHorizontal: 22, marginBottom: 18 },
  statStrip: {
    flexDirection: 'row', marginHorizontal: 22, marginBottom: 28,
    backgroundColor: colors.card, borderRadius: 14,
    borderWidth: 1, borderColor: colors.hairline, paddingVertical: 16,
  },
  statCell: { flex: 1, alignItems: 'center' },
  statDivider: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.hairline },
  statN: { fontSize: 24, fontWeight: '600', color: colors.ink },
  statLabel: { fontSize: 12, color: colors.secondary, marginTop: 3 },
  route: { paddingHorizontal: 22, marginBottom: 30 },
  routeHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  techName: { fontFamily: font.serif, fontSize: 21, color: colors.ink },
  techProgress: { fontSize: type.small, color: colors.secondary },
  track: {
    height: 3, borderRadius: 2, backgroundColor: colors.hairline,
    overflow: 'hidden', marginTop: 10, marginBottom: 14,
  },
  fill: { height: 3, backgroundColor: colors.accent },
  routeCard: {
    backgroundColor: colors.card, borderRadius: 14,
    borderWidth: 1, borderColor: colors.hairline, paddingHorizontal: 18,
  },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.hairline },
  jobRow: { flexDirection: 'row', alignItems: 'center', minHeight: 62 },
  jobName: { fontSize: 16, color: colors.ink, fontWeight: '500' },
  flagMark: { color: colors.accent, fontSize: 13, fontWeight: '600' },
  jobSub: { fontSize: 13, color: colors.secondary, marginTop: 3 },
  activeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
});
