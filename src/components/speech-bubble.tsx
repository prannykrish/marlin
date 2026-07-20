import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, Text, View } from 'react-native';

import { useIsDemo } from '@/lib/store';
import { colors, SCREENSHOT_MODE, touch } from '@/lib/theme';

type Props = {
  children: string;
  /** Which way the tail points — at the thing the user should look at. */
  tail?: 'down' | 'up';
  /** Where along the bubble the tail sits. */
  align?: 'center' | 'left' | 'right';
  style?: StyleProp<ViewStyle>;
};

/**
 * The demo's voice: a speech bubble whose tail points at the next thing to
 * tap, so a prospect's eyes go exactly where the flow goes. Rendered only
 * for the shared demo account — real crews and owners never see it.
 */
export function SpeechBubble({ children, tail = 'down', align = 'center', style }: Props) {
  const isDemo = useIsDemo();
  if (!isDemo || SCREENSHOT_MODE) return null;

  const tailAlign =
    align === 'left' ? styles.tailLeft : align === 'right' ? styles.tailRight : styles.tailCenter;

  return (
    <View style={style}>
      {tail === 'up' && <View style={[styles.tail, styles.tailUp, tailAlign]} />}
      <View style={styles.bubble}>
        <Text style={styles.text}>{children}</Text>
      </View>
      {tail === 'down' && <View style={[styles.tail, styles.tailDown, tailAlign]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    backgroundColor: colors.accent,
    borderRadius: touch.radius,
    paddingHorizontal: 14,
    paddingVertical: 11,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  text: {
    color: colors.onAccent,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '500',
  },
  tail: {
    width: 14,
    height: 14,
    backgroundColor: colors.accent,
    transform: [{ rotate: '45deg' }],
  },
  tailDown: { marginTop: -8 },
  tailUp: { marginBottom: -8 },
  tailCenter: { alignSelf: 'center' },
  tailLeft: { alignSelf: 'flex-start', marginLeft: 24 },
  tailRight: { alignSelf: 'flex-end', marginRight: 24 },
});
