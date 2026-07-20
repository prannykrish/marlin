import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SpeechBubble } from '@/components/speech-bubble';
import { Display, Hairline, PrimaryButton, Sub, TopBar } from '@/components/ui';
import { fmtTime } from '@/lib/report-html';
import { useStore } from '@/lib/store';
import { colors, DIM, font, type } from '@/lib/theme';
import { COMPANY } from '@/lib/types';

// What the customer sees — served as a web page from a link in their email
// or text, like package tracking. No app to install. In this demo it follows
// Denise Harper's visit, live off the same data the crew is writing.

const PERSONA = 'c-harper';

export default function CustomerTracking() {
  const day = useStore((s) => s.day);
  const details = day.find((d) => d.customer.id === PERSONA);
  if (!details) return null;
  const { job, customer, tech } = details;

  const status = job.status;
  const headline =
    status === 'done' ? 'All done.' :
    status === 'in_progress' ? 'In your backyard' : 'Coming today';
  const subline =
    status === 'done'
      ? `Finished at ${fmtTime(job.finishedAt)}. Your report is in your inbox.`
      : status === 'in_progress'
        ? `${tech.name.split(' ')[0]} started at ${fmtTime(job.startedAt)}, usually about 35 minutes.`
        : `${tech.name.split(' ')[0]} arrives ${job.window}.`;

  const steps: { label: string; time: string | null; state: 'done' | 'active' | 'pending' }[] = [
    {
      label: 'Confirmed',
      time: 'This morning',
      state: 'done',
    },
    {
      label: 'On the way',
      time: status === 'upcoming' ? null : 'Earlier today',
      state: status === 'upcoming' ? 'active' : 'done',
    },
    {
      label: 'Working',
      time: job.startedAt ? fmtTime(job.startedAt) : null,
      state: status === 'in_progress' ? 'active' : status === 'done' ? 'done' : 'pending',
    },
    {
      label: 'Done, report sent',
      time: job.finishedAt ? fmtTime(job.finishedAt) : null,
      state: status === 'done' ? 'done' : 'pending',
    },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top']}>
      <TopBar />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.headerBlock}>
          <Display>{headline}</Display>
          <Sub>{subline}</Sub>
        </View>

        <SpeechBubble tail="down" style={styles.bubble}>
          {job.status === 'done'
            ? 'The homeowner watched this go from Confirmed to Done in real time, and the report is in their inbox. Try booking a deep clean below.'
            : 'This is Denise’s view, opened from a text link, like package tracking. It follows the crew live.'}
        </SpeechBubble>

        <View style={styles.card}>
          {steps.map((s, i) => (
            <View key={s.label} style={styles.stepRow}>
              <View style={styles.railCol}>
                <View
                  style={[
                    styles.dot,
                    s.state === 'done' && styles.dotDone,
                    s.state === 'active' && styles.dotActive,
                  ]}
                />
                {i < steps.length - 1 && (
                  <View style={[styles.rail, s.state === 'done' && { backgroundColor: colors.accent }]} />
                )}
              </View>
              <View style={[styles.stepBody, s.state === 'pending' && { opacity: DIM }]}>
                <Text style={[styles.stepLabel, s.state === 'active' && { color: colors.accent }]}>
                  {s.label}
                </Text>
                {s.time ? <Text style={styles.stepTime}>{s.time}</Text> : null}
              </View>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          {[
            ['Where', customer.address],
            ['Technician', tech.name],
            ['Plan', 'Weekly service'],
          ].map(([label, value], i) => (
            <View key={label}>
              {i > 0 && <Hairline />}
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{label}</Text>
                <Text style={styles.detailValue}>{value}</Text>
              </View>
            </View>
          ))}
        </View>

        {status === 'done' && (
          <View style={{ paddingHorizontal: 22, marginTop: 6 }}>
            <PrimaryButton
              label="View your report"
              onPress={() => router.push({ pathname: '/report/[id]', params: { id: job.id } })}
            />
          </View>
        )}

        <View style={{ paddingHorizontal: 22, marginTop: 14 }}>
          <Pressable onPress={() => router.push('/customer/book')} style={styles.bookBtn}>
            <Text style={styles.bookBtnText}>Book a one-time deep clean</Text>
          </Pressable>
        </View>

        <Text style={styles.footNote}>
          This page opens from a link in your email or text. Nothing to install.{'\n'}
          {COMPANY.name}, {COMPANY.phone}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  headerBlock: { paddingHorizontal: 22, paddingTop: 14, paddingBottom: 22 },
  bubble: { paddingHorizontal: 22, marginBottom: 16 },
  card: {
    backgroundColor: colors.card, borderRadius: 14, marginHorizontal: 22, marginBottom: 16,
    borderWidth: 1, borderColor: colors.hairline, padding: 20,
  },
  stepRow: { flexDirection: 'row' },
  railCol: { width: 26, alignItems: 'center' },
  dot: {
    width: 12, height: 12, borderRadius: 6, marginTop: 3,
    borderWidth: 1.5, borderColor: colors.hairline, backgroundColor: colors.card,
  },
  dotDone: { backgroundColor: colors.accent, borderColor: colors.accent },
  dotActive: { borderColor: colors.accent, borderWidth: 3 },
  rail: { flex: 1, width: 2, backgroundColor: colors.hairline, marginVertical: 4, minHeight: 22 },
  stepBody: { flex: 1, paddingBottom: 24, marginLeft: 10 },
  stepLabel: { fontSize: 16, color: colors.ink, fontWeight: '500' },
  stepTime: { fontSize: 13, color: colors.secondary, marginTop: 2 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 13 },
  detailLabel: { fontSize: 15, color: colors.secondary },
  detailValue: { fontSize: 15, color: colors.ink, fontWeight: '500', flexShrink: 1, textAlign: 'right' },
  bookBtn: {
    minHeight: 52, borderRadius: 12, borderWidth: 1, borderColor: colors.hairline,
    backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center',
  },
  bookBtnText: { fontSize: 16, color: colors.accent, fontWeight: '600' },
  footNote: {
    textAlign: 'center', color: colors.faint, fontSize: 12, lineHeight: 18,
    marginTop: 26, paddingHorizontal: 40,
  },
});
