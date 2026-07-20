import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { showDialog } from '@/components/dialog';
import { SpeechBubble } from '@/components/speech-bubble';
import { Label, PrimaryButton, TopBar } from '@/components/ui';
import { photoSrc } from '@/lib/demo-photos';
import { buildQuoteHtml, type QuoteItem } from '@/lib/report-html';
import { useIsDemo, useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { emailPhotoUrl, REPORT_TO_OVERRIDE } from '@/lib/sync';
import { colors, font, touch, type } from '@/lib/theme';
import { COMPANY, type IssueTag } from '@/lib/types';

// From field flag to money: the owner opens a pre-filled quote, adjusts a
// price or two, and sends. The template does the writing.

const TEMPLATES: Record<IssueTag, QuoteItem[]> = {
  'Equipment': [
    { description: 'Replace filter manifold fitting and O-ring', price: 85 },
    { description: 'Labor, 1 hour', price: 95 },
  ],
  'Leak': [
    { description: 'Pressure test and dye check', price: 150 },
    { description: 'Seal repair', price: 220 },
  ],
  'Crack / tile': [
    { description: 'Re-secure waterline tiles', price: 140 },
    { description: 'Grout and sealant', price: 60 },
  ],
  'Green water': [
    { description: 'Shock treatment and algaecide', price: 90 },
    { description: 'Filter deep clean', price: 75 },
  ],
  'Other': [
    { description: 'Service call and assessment', price: 85 },
  ],
};

export default function QuoteComposer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const day = useStore((s) => s.day);
  const setHandled = useStore((s) => s.setIssueHandled);
  const isDemo = useIsDemo();

  const found = day
    .flatMap((d) => d.issues.map((issue) => ({ issue, d })))
    .find((r) => r.issue.id === id);

  const [items, setItems] = useState<QuoteItem[]>(
    () => (found ? [...TEMPLATES[found.issue.tag]] : [])
  );
  const [note, setNote] = useState(() =>
    found
      ? `Hi ${found.d.customer.name.split(' ')[0]}, ${found.d.tech.name.split(' ')[0]} spotted this during today's visit. Here's what it will take to fix it.`
      : ''
  );
  const [busy, setBusy] = useState(false);

  if (!found) return null;
  const { issue, d } = found;
  const total = items.reduce((s, i) => s + i.price, 0);

  const setItem = (idx: number, patch: Partial<QuoteItem>) =>
    setItems(items.map((it, i) => (i === idx ? { ...it, ...patch } : it)));

  const send = async () => {
    setBusy(true);
    const html = buildQuoteHtml({
      customer: d.customer, issue, items, note, resolvePhoto: emailPhotoUrl,
    });
    let delivered = false;
    if (!isDemo && supabase) {
      try {
        const { error } = await supabase.functions.invoke('send-report', {
          body: {
            to: REPORT_TO_OVERRIDE ?? d.customer.email,
            subject: `A quote from ${COMPANY.name}`,
            html,
          },
        });
        delivered = !error;
      } catch {
        delivered = false;
      }
    } else {
      await new Promise((r) => setTimeout(r, 900));
      delivered = true;
    }
    setHandled(issue.id);
    setBusy(false);
    showDialog({
      title: delivered ? 'Quote sent' : 'Quote saved',
      message: delivered
        ? `$${total.toFixed(0)} quote emailed to ${d.customer.email}. It's marked handled in your inbox.`
        : 'Email could not be sent right now. The issue is marked handled; resend from your quotes later.',
      actions: [{ label: 'OK', style: 'cancel', onPress: () => router.back() }],
    });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top']}>
      <TopBar onBack={() => router.back()} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Quote</Text>
          <Text style={styles.sub}>{d.customer.name}, {d.customer.address}</Text>

          <SpeechBubble tail="down" style={{ marginTop: 16 }}>
            Pre-filled from the flag. Adjust a price if you want, then send.
            The customer gets a clean email with the photo attached.
          </SpeechBubble>

          <View style={styles.issueCard}>
            {issue.photoUri ? (
              <Image source={{ uri: photoSrc(issue.photoUri) }} style={styles.issuePhoto} />
            ) : null}
            <View style={{ flex: 1 }}>
              <Text style={styles.issueTag}>{issue.tag}</Text>
              <Text style={styles.issueNote} numberOfLines={3}>{issue.note}</Text>
            </View>
          </View>

          <Label style={styles.section}>Message</Label>
          <TextInput
            style={styles.noteInput}
            value={note}
            onChangeText={setNote}
            multiline
            selectionColor={colors.accent}
          />

          <Label style={styles.section}>Line items</Label>
          <View style={styles.card}>
            {items.map((it, i) => (
              <View key={i} style={[styles.itemRow, i < items.length - 1 && styles.rowBorder]}>
                <TextInput
                  style={styles.itemDesc}
                  value={it.description}
                  onChangeText={(t) => setItem(i, { description: t })}
                  selectionColor={colors.accent}
                />
                <Text style={styles.dollar}>$</Text>
                <TextInput
                  style={styles.itemPrice}
                  value={String(it.price)}
                  onChangeText={(t) => setItem(i, { price: Number(t.replace(/[^0-9]/g, '')) || 0 })}
                  keyboardType="number-pad"
                  selectionColor={colors.accent}
                />
                <Pressable hitSlop={10} onPress={() => setItems(items.filter((_, x) => x !== i))}>
                  <Text style={styles.removeGlyph}>✕</Text>
                </Pressable>
              </View>
            ))}
            <Pressable
              style={styles.addRow}
              onPress={() => setItems([...items, { description: 'New item', price: 0 }])}
            >
              <Text style={styles.addText}>+ Add item</Text>
            </Pressable>
          </View>

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>${total.toFixed(0)}</Text>
          </View>

          <PrimaryButton
            label="Send quote"
            onPress={send}
            busy={busy}
            disabled={items.length === 0}
            hint={`Emails ${d.customer.email} with the photo attached`}
          />
          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 22, paddingTop: 8 },
  title: { fontFamily: font.serif, fontSize: 28, color: colors.ink },
  sub: { fontSize: type.small, color: colors.secondary, marginTop: 6 },
  issueCard: {
    flexDirection: 'row', gap: 14, marginTop: 18,
    backgroundColor: colors.card, borderRadius: touch.radius,
    borderWidth: 1, borderColor: colors.hairline, padding: 14,
  },
  issuePhoto: { width: 64, height: 64, borderRadius: 10 },
  issueTag: { fontSize: 13, fontWeight: '600', color: colors.accent },
  issueNote: { fontSize: 13, color: colors.secondary, marginTop: 4, lineHeight: 18 },
  section: { marginTop: 24, marginBottom: 10 },
  noteInput: {
    backgroundColor: colors.card, borderRadius: touch.radius,
    borderWidth: 1, borderColor: colors.hairline,
    minHeight: 76, padding: 14, fontSize: 15, color: colors.ink,
    lineHeight: 21, textAlignVertical: 'top',
  },
  card: {
    backgroundColor: colors.card, borderRadius: touch.radius,
    borderWidth: 1, borderColor: colors.hairline, paddingHorizontal: 16,
  },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.hairline },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: touch.target },
  itemDesc: { flex: 1, fontSize: 15, color: colors.ink, paddingVertical: 12 },
  dollar: { fontSize: 15, color: colors.secondary },
  itemPrice: { width: 56, fontSize: 16, fontWeight: '600', color: colors.ink, paddingVertical: 12 },
  removeGlyph: { fontSize: 14, color: colors.faint },
  addRow: { minHeight: 50, justifyContent: 'center' },
  addText: { fontSize: 15, color: colors.accent, fontWeight: '600' },
  totalRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline',
    paddingHorizontal: 4, marginTop: 18, marginBottom: 16,
  },
  totalLabel: { fontSize: 16, color: colors.secondary },
  totalValue: { fontFamily: font.serif, fontSize: 30, color: colors.ink },
});
