/**
 * Resets the PoolProof demo world, on demand. Run before a pitch, or any
 * time the cloud project has accumulated test clutter:
 *
 *   npm run demo:reset
 *   (or: node --env-file=.env scripts/reset-demo.mjs)
 *
 * Needs SUPABASE_SERVICE_ROLE_KEY in .env (Settings -> API -> service_role).
 *
 * What it does:
 *   1. Wipes the cloud mirror tables (jobs/tasks/readings/photos/issues,
 *      customers/techs) that real-account test runs pushed up.
 *   2. Verifies the showcase logins exist, creating any that are missing.
 *
 * Note the on-device demo needs no help: the shared demo account reseeds
 * itself on sign-in, after 30 idle minutes, and on a new day; it never
 * writes to the cloud at all.
 *
 * The showcase logins:
 *   demo      demo@poolproof.app / poolproof-demo          (walkthrough, all sides)
 *   crew      marcus@bluewaterpools.com / bluewater-crew
 *   owner     diane@bluewaterpools.com / bluewater-owner
 *   customer  denise.harper@example.com / poolproof-customer
 */

import { createClient } from '@supabase/supabase-js';

const URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL || !SERVICE_KEY) {
  console.error('Missing EXPO_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const db = createClient(URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const MIRROR_TABLES = ['tasks', 'readings', 'photos', 'issues', 'jobs', 'customers', 'techs'];

const ACCOUNTS = [
  { email: 'demo@poolproof.app', password: 'poolproof-demo', name: 'Demo', role: 'demo' },
  { email: 'marcus@bluewaterpools.com', password: 'bluewater-crew', name: 'Marcus Rivera', role: 'crew' },
  { email: 'diane@bluewaterpools.com', password: 'bluewater-owner', name: 'Diane Keller', role: 'owner' },
  { email: 'denise.harper@example.com', password: 'poolproof-customer', name: 'Denise Harper', role: 'customer' },
];

// 1. sweep the mirror tables
for (const table of MIRROR_TABLES) {
  const { error, count } = await db
    .from(table)
    .delete({ count: 'exact' })
    .neq('id', '__never__');
  if (error) {
    console.error(`  ${table}: ${error.message}`);
    process.exit(1);
  }
  console.log(`  cleared ${table} (${count ?? 0} rows)`);
}

// 2. make sure every showcase login exists
const { data: existing, error: listErr } = await db.auth.admin.listUsers({ perPage: 1000 });
if (listErr) {
  console.error(`listing users: ${listErr.message}`);
  process.exit(1);
}
const have = new Set(existing.users.map((u) => u.email));
for (const a of ACCOUNTS) {
  if (have.has(a.email)) {
    console.log(`  account ok: ${a.email}`);
    continue;
  }
  const { error } = await db.auth.admin.createUser({
    email: a.email,
    password: a.password,
    email_confirm: true,
    user_metadata: { name: a.name, role: a.role },
  });
  console.log(error ? `  create ${a.email}: ${error.message}` : `  created: ${a.email}`);
}

console.log('\nDemo world is clean. Showcase logins:');
for (const a of ACCOUNTS) console.log(`  ${a.role.padEnd(8)} ${a.email} / ${a.password}`);
