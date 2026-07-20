import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { create } from 'zustand';

import { colors, font, touch } from '@/lib/theme';

type DialogAction = {
  label: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
};

type DialogConfig = {
  title: string;
  message?: string;
  actions: DialogAction[];
};

type DialogStore = {
  config: DialogConfig | null;
  show: (config: DialogConfig) => void;
  hide: () => void;
};

const useDialogStore = create<DialogStore>((set) => ({
  config: null,
  show: (config) => set({ config }),
  hide: () => set({ config: null }),
}));

/** PoolProof-themed replacement for Alert.alert. */
export function showDialog(config: DialogConfig) {
  useDialogStore.getState().show(config);
}

export function showError(title: string, message: string) {
  showDialog({ title, message, actions: [{ label: 'OK', style: 'cancel' }] });
}

export function DialogHost() {
  const config = useDialogStore((s) => s.config);
  const hide = useDialogStore((s) => s.hide);

  if (!config) return null;

  const cancel = config.actions.find((a) => a.style === 'cancel');

  const run = (action: DialogAction) => {
    hide();
    action.onPress?.();
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={() => cancel && run(cancel)}>
      <Pressable style={styles.backdrop} onPress={() => cancel && run(cancel)}>
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.title}>{config.title}</Text>
          {config.message != null && <Text style={styles.message}>{config.message}</Text>}
          <View style={styles.actions}>
            {config.actions.map((a, i) => (
              <Pressable
                key={i}
                onPress={() => run(a)}
                style={({ pressed }) => [
                  styles.action,
                  i > 0 && styles.actionBorder,
                  pressed && { opacity: 0.6 },
                ]}
              >
                <Text
                  style={[
                    styles.actionText,
                    a.style === 'cancel' && styles.actionCancel,
                    a.style === 'destructive' && styles.actionDestructive,
                  ]}
                >
                  {a.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 29, 29, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  card: {
    backgroundColor: colors.paper,
    borderRadius: touch.radius + 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    paddingTop: 22,
    width: '100%',
    maxWidth: 340,
  },
  title: {
    fontFamily: font.serif,
    fontSize: 22,
    color: colors.ink,
    textAlign: 'center',
    paddingHorizontal: 22,
  },
  message: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.secondary,
    textAlign: 'center',
    paddingHorizontal: 22,
    marginTop: 8,
  },
  actions: {
    marginTop: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },
  action: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  actionBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },
  actionText: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.accent,
  },
  actionCancel: {
    color: colors.secondary,
    fontWeight: '400',
  },
  actionDestructive: {
    color: colors.ink,
  },
});
