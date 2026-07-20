import { router, usePathname } from 'expo-router';
import React from 'react';
import {
  ActivityIndicator, Image, Pressable, StyleSheet, Text, View,
  type ViewStyle,
} from 'react-native';

import { DemoBanner } from '@/components/demo-banner';
import { showDialog } from '@/components/dialog';
import { SideSwitch } from '@/components/side-switch';
import { canSwitchSides } from '@/lib/auth';
import { useIsDemo, useStore } from '@/lib/store';
import { colors, font, SCREENSHOT_MODE, touch, type } from '@/lib/theme';

// ---------- top bar: logo left, sync + side switch + account right ----------

export function TopBar({ onBack }: { onBack?: () => void }) {
  const user = useStore((s) => s.user);
  const signOut = useStore((s) => s.signOut);
  const resetDemo = useStore((s) => s.resetDemo);
  const isDemo = useIsDemo();
  const pathname = usePathname();

  // Demo cycles crew -> owner -> customer; owners flip owner <-> customer.
  const nextSide = (): '/crew/today' | '/owner' | '/customer' => {
    if (pathname.startsWith('/owner')) return '/customer';
    if (pathname.startsWith('/customer')) return isDemo ? '/crew/today' : '/owner';
    return '/owner';
  };

  const confirmSignOut = () =>
    showDialog({
      title: 'Sign out?',
      actions: [
        { label: 'Cancel', style: 'cancel' },
        { label: 'Sign out', style: 'destructive', onPress: () => { signOut().catch(() => {}); } },
      ],
    });

  const confirmReset = () => {
    if (!isDemo) return;
    showDialog({
      title: 'Reset the demo day?',
      message: 'Puts the route back to mid-route, ready to walk through again.',
      actions: [
        { label: 'Cancel', style: 'cancel' },
        { label: 'Reset', style: 'destructive', onPress: resetDemo },
      ],
    });
  };

  return (
    <View>
      <View style={styles.topBar}>
        {onBack ? (
          <Pressable onPress={onBack} hitSlop={14} style={styles.backBtn}>
            <Text style={styles.backGlyph}>‹</Text>
          </Pressable>
        ) : (
          <Image source={require('../../assets/images/logo-mark.png')} style={styles.logo} />
        )}
        <View style={{ flex: 1 }} />
        <SyncText />
        <View style={styles.rightButtons}>
          {canSwitchSides(user) && !SCREENSHOT_MODE && (
            <SideSwitch onPress={() => router.replace(nextSide())} onLongPress={confirmReset} />
          )}
          <SideSwitch
            glyph={(user?.name[0] ?? '•').toUpperCase()}
            onPress={confirmSignOut}
          />
        </View>
      </View>
      <DemoBanner />
    </View>
  );
}

/**
 * Passive connectivity indicator — never something a crew manages. Sync is
 * automatic: writes land locally, the queue drains itself whenever it can.
 * (Long-press simulates offline — a stage prop for pitches, demo only.)
 */
export function SyncText() {
  const online = useStore((s) => s.online);
  const pending = useStore((s) => s.pending);
  const setOnline = useStore((s) => s.setOnline);
  const isDemo = useIsDemo();
  const label = !online
    ? `Offline, ${pending} saved`
    : pending > 0
      ? `Syncing ${pending}`
      : 'Synced';
  return (
    <Pressable
      onLongPress={isDemo ? () => setOnline(!online) : undefined}
      hitSlop={10}
      style={{ marginRight: 14 }}
    >
      <Text style={[styles.syncText, !online && { color: colors.ink }]}>{label}</Text>
    </Pressable>
  );
}

// ---------- text ----------

export function Display({ children, style }: { children: React.ReactNode; style?: object }) {
  return <Text style={[styles.display, style]}>{children}</Text>;
}

export function Sub({ children, style }: { children: React.ReactNode; style?: object }) {
  return <Text style={[styles.sub, style]}>{children}</Text>;
}

export function Label({ children, style }: { children: string; style?: object }) {
  return <Text style={[styles.smallLabel, style]}>{children}</Text>;
}

export function Hairline({ style }: { style?: ViewStyle }) {
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: colors.hairline }, style]} />;
}

// ---------- buttons ----------

export function PrimaryButton({
  label, onPress, disabled, busy, hint,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  hint?: string;
}) {
  return (
    <View>
      <Pressable
        onPress={onPress}
        disabled={disabled || busy}
        style={({ pressed }) => [
          styles.primaryBtn,
          { opacity: disabled ? 0.35 : pressed ? 0.85 : 1 },
        ]}
      >
        {busy ? (
          <ActivityIndicator color={colors.onAccent} />
        ) : (
          <Text style={styles.primaryBtnText}>{label}</Text>
        )}
      </Pressable>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export function GhostButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.ghostBtn, pressed && { opacity: 0.7 }]}
    >
      <Text style={styles.ghostBtnText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 22, paddingTop: 10, paddingBottom: 6, minHeight: 54,
  },
  logo: { width: 30, height: 30 },
  backBtn: { width: 30, height: 30, alignItems: 'flex-start', justifyContent: 'center' },
  backGlyph: { fontSize: 30, color: colors.ink, lineHeight: 32, fontWeight: '400' },
  rightButtons: { flexDirection: 'row', gap: 10 },
  syncText: { fontSize: 13, color: colors.faint },
  display: {
    fontFamily: font.serif, fontSize: type.display, color: colors.ink,
    letterSpacing: 0.2, lineHeight: 42,
  },
  sub: { fontSize: type.body, color: colors.secondary, marginTop: 4 },
  smallLabel: {
    fontSize: 13, color: colors.secondary, fontWeight: '600', letterSpacing: 0.1,
  },
  primaryBtn: {
    minHeight: touch.target, borderRadius: touch.radius, backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20,
  },
  primaryBtnText: { color: colors.onAccent, fontSize: 17, fontWeight: '600' },
  ghostBtn: {
    minHeight: touch.target - 8, borderRadius: touch.radius,
    borderWidth: 1, borderColor: colors.hairline, backgroundColor: colors.card,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18,
  },
  ghostBtnText: { color: colors.ink, fontSize: 16, fontWeight: '500' },
  hint: { textAlign: 'center', color: colors.secondary, fontSize: 13, marginTop: 8 },
});
