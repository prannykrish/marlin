import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PaymentSheet } from '@/components/payment-sheet';
import { SpeechBubble } from '@/components/speech-bubble';
import { Display, Label, PrimaryButton, Sub, TopBar } from '@/components/ui';
import { useStore } from '@/lib/store';
import { colors, font, type } from '@/lib/theme';

// Booking + deposit, the acquisition funnel: pick a day, pick a slot,
// card is held now and charged when the pool is done. Payment is a demo
// stub — this screen is the Stripe PaymentSheet integration point.

const PRICE = 149;
const SLOTS: { group: string; times: string[] }[] = [
  { group: 'Morning', times: ['8:00 AM', '9:30 AM'] },
  { group: 'Afternoon', times: ['1:00 PM', '2:30 PM', '4:00 PM'] },
];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function ymd(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Weeks (rows of 7) for a month; null = empty cell. */
function monthMatrix(year: number, month: number): (number | null)[][] {
  const first = new Date(year, month, 1).getDay();
  const count = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array<null>(first).fill(null),
    ...Array.from({ length: count }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export default function Book() {
  const bookJob = useStore((s) => s.bookJob);
  const now = new Date();
  const [offset, setOffset] = useState(0); // months ahead of current
  const [selected, setSelected] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [stage, setStage] = useState<'form' | 'booked'>('form');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [bookedLabel, setBookedLabel] = useState('');

  const view = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const weeks = monthMatrix(view.getFullYear(), view.getMonth());
  const todayNum = offset === 0 ? now.getDate() : 0;

  const pay = () => {
    if (!selected || !slot) return;
    setPaying(true);
    setTimeout(() => {
      bookJob(selected, slot);
      const d = new Date(selected + 'T12:00:00');
      setBookedLabel(
        `${d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })} at ${slot}`
      );
      setPaying(false);
      setSheetOpen(false);
      setStage('booked');
    }, 1300);
  };

  if (stage === 'booked') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top']}>
        <TopBar onBack={() => router.back()} />
        <View style={styles.confirmWrap}>
          <Display>You're booked.</Display>
          <Sub style={{ textAlign: 'center' }}>{bookedLabel}</Sub>
          <SpeechBubble tail="up" style={{ marginTop: 18 }}>
            The deposit is held, charged only when the work is done. And this
            booking is already sitting on the crew’s route.
          </SpeechBubble>
          <Text style={styles.confirmNote}>
            Your card was authorized for ${PRICE}. It's only charged once the work
            is done and your photo report is in your inbox. We'll text you when
            we're on the way.
          </Text>
          <View style={{ alignSelf: 'stretch', marginTop: 30 }}>
            <PrimaryButton label="Track your visit" onPress={() => router.replace('/customer')} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top']}>
      <TopBar onBack={() => router.back()} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 46 }}>
        <View style={styles.headerBlock}>
          <Display>Book a deep clean</Display>
          <Sub>One-time visit: brush, vacuum, full chemical balance, photo report.</Sub>
        </View>

        {/* calendar */}
        <View style={styles.card}>
          <View style={styles.monthRow}>
            <Pressable
              onPress={() => setOffset(Math.max(0, offset - 1))}
              hitSlop={12}
              style={{ opacity: offset === 0 ? 0.25 : 1 }}
            >
              <Text style={styles.monthArrow}>‹</Text>
            </Pressable>
            <Text style={styles.monthName}>{MONTHS[view.getMonth()]} {view.getFullYear()}</Text>
            <Pressable onPress={() => setOffset(Math.min(2, offset + 1))} hitSlop={12}>
              <Text style={styles.monthArrow}>›</Text>
            </Pressable>
          </View>
          <View style={styles.dowRow}>
            {DOW.map((d, i) => <Text key={i} style={styles.dow}>{d}</Text>)}
          </View>
          {weeks.map((week, wi) => (
            <View key={wi} style={styles.weekRow}>
              {week.map((d, di) => {
                if (!d) return <View key={di} style={styles.dayCell} />;
                const past = offset === 0 && d < todayNum;
                const key = ymd(view.getFullYear(), view.getMonth(), d);
                const on = selected === key;
                return (
                  <Pressable
                    key={di}
                    disabled={past}
                    onPress={() => setSelected(on ? null : key)}
                    style={[styles.dayCell, on && styles.dayOn]}
                  >
                    <Text style={[styles.dayText, past && { color: colors.faint }, on && { color: colors.onAccent }]}>
                      {d}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        {/* time slots */}
        {SLOTS.map(({ group, times }) => (
          <View key={group} style={styles.slotGroup}>
            <Label>{group}</Label>
            <View style={styles.slotRow}>
              {times.map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setSlot(slot === t ? null : t)}
                  style={[styles.slotChip, slot === t && styles.slotOn]}
                >
                  <Text style={[styles.slotText, slot === t && { color: colors.onAccent }]}>{t}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ))}

        {/* payment */}
        <View style={styles.payBlock}>
          <PrimaryButton
            label="Continue to payment"
            disabled={!selected || !slot}
            onPress={() => setSheetOpen(true)}
            hint={!selected || !slot ? 'Choose a day and a time' : 'Deposit held, charged after the visit'}
          />
        </View>
      </ScrollView>

      <PaymentSheet
        visible={sheetOpen}
        amount={PRICE}
        busy={paying}
        onPay={pay}
        onClose={() => setSheetOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  headerBlock: { paddingHorizontal: 22, paddingTop: 14, paddingBottom: 22 },
  card: {
    backgroundColor: colors.card, borderRadius: 14, marginHorizontal: 22,
    borderWidth: 1, borderColor: colors.hairline, padding: 16,
  },
  monthRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 8, marginBottom: 10,
  },
  monthName: { fontFamily: font.serif, fontSize: 18, color: colors.ink },
  monthArrow: { fontSize: 26, color: colors.ink, paddingHorizontal: 10 },
  dowRow: { flexDirection: 'row', marginBottom: 4 },
  dow: { flex: 1, textAlign: 'center', fontSize: 11, color: colors.faint, fontWeight: '600' },
  weekRow: { flexDirection: 'row' },
  dayCell: {
    flex: 1, aspectRatio: 1.15, alignItems: 'center', justifyContent: 'center',
    borderRadius: 10, margin: 1,
  },
  dayOn: { backgroundColor: colors.accent },
  dayText: { fontSize: 15, color: colors.ink },
  slotGroup: { paddingHorizontal: 22, marginTop: 24 },
  slotRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  slotChip: {
    borderRadius: 999, borderWidth: 1, borderColor: colors.hairline,
    backgroundColor: colors.card, paddingHorizontal: 20, paddingVertical: 12,
  },
  slotOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  slotText: { fontSize: 15, color: colors.ink, fontWeight: '500' },
  payBlock: { paddingHorizontal: 22, marginTop: 36, alignItems: 'stretch' },
  price: { fontFamily: font.serif, fontSize: 40, color: colors.ink, textAlign: 'center' },
  payNote: { fontSize: 14, color: colors.secondary, textAlign: 'center', marginTop: 4, marginBottom: 20 },
  cardRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.hairline,
    paddingHorizontal: 18, minHeight: 54, marginBottom: 14,
  },
  cardText: { fontSize: 16, color: colors.ink, fontWeight: '500' },
  cardCheck: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
  confirmWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 34, marginTop: -60 },
  confirmNote: {
    fontSize: 14, color: colors.secondary, textAlign: 'center',
    lineHeight: 21, marginTop: 18,
  },
});
