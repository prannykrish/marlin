import { Redirect } from 'expo-router';

import { SignIn } from '@/components/sign-in';
import { homeFor } from '@/lib/auth';
import { useStore } from '@/lib/store';

// Real auth gate: no session -> sign in. Signed in -> land on your side.
// The shared demo account (see lib/auth.ts) opens on the crew side with
// the speech-bubble walkthrough turned on.
export default function Entry() {
  const ready = useStore((s) => s.ready);
  const user = useStore((s) => s.user);

  if (!ready) return null;
  if (!user) return <SignIn />;
  return <Redirect href={homeFor(user)} />;
}
