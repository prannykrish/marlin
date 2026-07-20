import { supabase } from './supabase';

/**
 * crew — Marcus's field view. owner — Diane's board and issue inbox.
 * customer — the homeowner's tracking/booking page. demo — the shared
 * walkthrough account: every side, with the speech-bubble guidance on.
 */
export type Role = 'crew' | 'owner' | 'customer' | 'demo';

export type AppUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
};

export const DEMO_EMAIL = 'demo@poolproof.app';
export const DEMO_PASSWORD = 'poolproof-demo';

/** Demo cycles all three sides; owners can flip to the customer view. */
export function canSwitchSides(user: AppUser | null): boolean {
  return user?.role === 'demo' || user?.role === 'owner';
}

/** Landing route per role. */
export function homeFor(user: AppUser): '/crew/today' | '/owner' | '/customer' {
  switch (user.role) {
    case 'owner': return '/owner';
    case 'customer': return '/customer';
    default: return '/crew/today';
  }
}

function client() {
  if (!supabase) {
    throw new Error('Backend not configured. Set EXPO_PUBLIC_SUPABASE_* in .env');
  }
  return supabase;
}

function toAppUser(u: {
  id: string;
  email?: string;
  user_metadata: Record<string, unknown>;
}): AppUser {
  return {
    id: u.id,
    email: u.email ?? '',
    name: typeof u.user_metadata.name === 'string' ? u.user_metadata.name : 'Guest',
    role: (u.user_metadata.role as Role) ?? 'customer',
  };
}

export async function currentUser(): Promise<AppUser | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const u = data.session?.user;
  return u ? toAppUser(u) : null;
}

export async function signIn(email: string, password: string): Promise<AppUser> {
  const { data, error } = await client().auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return toAppUser(data.user);
}

export async function signUp(name: string, email: string, password: string): Promise<AppUser> {
  const { data, error } = await client().auth.signUp({
    email,
    password,
    options: { data: { name: name.trim(), role: 'customer' } },
  });
  if (error) throw new Error(error.message);
  if (!data.user) throw new Error('Sign up failed. Please try again.');
  return toAppUser(data.user);
}

export async function signOut(): Promise<void> {
  await client().auth.signOut();
}
