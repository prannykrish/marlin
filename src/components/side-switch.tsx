import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '@/lib/theme';

type Props = {
  onPress: () => void;
  onLongPress?: () => void;
  /** Defaults to the side-switch glyph; pass an initial for a plain avatar. */
  glyph?: string;
};

/** The side switch — deliberately quiet, but always in the same corner. */
export function SideSwitch({ onPress, onLongPress, glyph = '⇄' }: Props) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      hitSlop={8}
      style={({ pressed }) => [styles.circle, pressed && styles.pressed]}
    >
      <Text style={styles.glyph}>{glyph}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  pressed: { opacity: 0.5 },
  glyph: {
    fontSize: 18,
    color: colors.ink,
    lineHeight: 22,
  },
});
