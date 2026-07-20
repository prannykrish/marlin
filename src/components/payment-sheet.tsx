import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SpeechBubble } from '@/components/speech-bubble';
import { PrimaryButton } from '@/components/ui';
import { colors, font, touch } from '@/lib/theme';

/**
 * The payment sheet, modeled on Comet's: grab handle, the amount, a prefilled
 * card on file, one Pay button. This is the drop-in point for Stripe's native
 * PaymentSheet in production; the demo confirms against the test card.
 */
export function PaymentSheet({
  visible, amount, busy, onPay, onClose,
}: {
  visible: boolean;
  amount: number;
  busy: boolean;
  onPay: () => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={busy ? undefined : onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={busy ? undefined : onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}>
          <View style={styles.handle} />

          <Text style={styles.amount}>${amount}</Text>
          <Text style={styles.sub}>Held now, charged when your pool is done.</Text>

          <View style={styles.cardRow}>
            <View style={styles.cardGlyph}>
              <View style={styles.cardStripe} />
            </View>
            <Text style={styles.cardText}>Visa ···· 4242</Text>
            <View style={styles.check} />
          </View>

          <SpeechBubble tail="down">
            Nothing to type. Tap Pay, it runs against the saved test card.
          </SpeechBubble>

          <PrimaryButton label={busy ? 'Paying' : `Pay $${amount}`} busy={busy} onPress={onPay} />

          <Text style={styles.secured}>Secured by Stripe</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(26,29,29,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.paper,
    borderTopLeftRadius: 22, borderTopRightRadius: 22,
    paddingHorizontal: 24, paddingTop: 10, gap: 16,
  },
  handle: {
    width: 44, height: 5, borderRadius: 3, alignSelf: 'center',
    backgroundColor: colors.hairline, marginBottom: 4,
  },
  amount: {
    fontFamily: font.serif, fontSize: 40, color: colors.ink, textAlign: 'center',
  },
  sub: { fontSize: 14, color: colors.secondary, textAlign: 'center', marginTop: -10 },
  cardRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: colors.card, borderRadius: touch.radius,
    borderWidth: 1, borderColor: colors.hairline,
    paddingHorizontal: 18, minHeight: 56,
  },
  cardGlyph: {
    width: 28, height: 19, borderRadius: 4,
    borderWidth: 1.5, borderColor: colors.ink, overflow: 'hidden',
  },
  cardStripe: { height: 5, backgroundColor: colors.ink, marginTop: 3 },
  cardText: { flex: 1, fontSize: 16, fontWeight: '500', color: colors.ink },
  check: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
  secured: { fontSize: 12, color: colors.faint, textAlign: 'center', paddingBottom: 2 },
});
