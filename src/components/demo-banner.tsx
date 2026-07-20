import { usePathname } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useIsDemo } from '@/lib/store';
import { colors, SCREENSHOT_MODE } from '@/lib/theme';

/**
 * The demo account always knows which side of PoolProof it's on and how to
 * cross over. Invisible to real crews, owners, and customers.
 */
export function DemoBanner() {
  const isDemo = useIsDemo();
  const pathname = usePathname();

  if (!isDemo || SCREENSHOT_MODE) return null;

  const text = pathname.startsWith('/owner')
    ? 'Owner side: Diane’s board. Tap ⇄ for the customer’s view.'
    : pathname.startsWith('/customer')
      ? 'Customer side: opened from a text link, no app. Tap ⇄ to go back to the crew.'
      : 'Crew side: Marcus’s day in the field. Tap ⇄ to switch sides.';

  return (
    <View style={styles.banner}>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.accent,
    paddingVertical: 7,
    paddingHorizontal: 22,
  },
  text: {
    color: colors.onAccent,
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 17,
  },
});
