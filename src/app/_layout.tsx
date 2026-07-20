import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';

import { DialogHost } from '@/components/dialog';
import { SignIn } from '@/components/sign-in';
import { useStore } from '@/lib/store';
import { colors } from '@/lib/theme';

export default function RootLayout() {
  const ready = useStore((s) => s.ready);
  const user = useStore((s) => s.user);
  const init = useStore((s) => s.init);

  useEffect(() => {
    init();
  }, [init]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.paper }} />;

  // Auth gate for the whole app: no session, no screens.
  if (!user) {
    return (
      <>
        <StatusBar style="dark" />
        <SignIn />
        <DialogHost />
      </>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.paper },
        }}
      />
      <DialogHost />
    </>
  );
}
