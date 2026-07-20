-- Marlin backend schema: mirrors the on-device SQLite tables. The app is
-- offline-first — these tables receive mirrored state from the device sync
-- queue; they are not the source of truth during a route.
--
-- Apply with: supabase db push   (or paste into the SQL editor)

create table if not exists techs (
  id text primary key,
  name text not null,
  initials text not null
);

create table if not exists customers (
  id text primary key,
  name text not null,
  email text not null,
  address text not null,
  gate_code text,
  pet_note text,
  notes text
);

create table if not exists jobs (
  id text primary key,
  customer_id text not null,
  tech_id text not null,
  date text not null,
  route_order integer not null,
  "window" text not null,
  status text not null,
  started_at text,
  finished_at text,
  report_sent_at text
);

create table if not exists tasks (
  id text primary key,
  job_id text not null,
  label text not null,
  sort integer not null,
  done integer not null default 0
);

create table if not exists readings (
  id text primary key,
  job_id text not null,
  kind text not null,
  value real
);

create table if not exists photos (
  id text primary key,
  job_id text not null,
  kind text not null,
  uri text not null,
  created_at text not null
);

create table if not exists issues (
  id text primary key,
  job_id text not null,
  tag text not null,
  note text not null,
  photo_uri text,
  status text not null,
  created_at text not null
);

-- DEMO-ONLY access policy: the anon key may read/write everything.
-- Before real customers touch this, replace with per-company auth
-- (company_id column + RLS keyed to auth.jwt()).
alter table techs enable row level security;
alter table customers enable row level security;
alter table jobs enable row level security;
alter table tasks enable row level security;
alter table readings enable row level security;
alter table photos enable row level security;
alter table issues enable row level security;

do $$
declare t text;
begin
  foreach t in array array['techs','customers','jobs','tasks','readings','photos','issues'] loop
    execute format('drop policy if exists "demo anon all" on %I', t);
    execute format('create policy "demo anon all" on %I for all to anon using (true) with check (true)', t);
    execute format('drop policy if exists "demo authed all" on %I', t);
    execute format('create policy "demo authed all" on %I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- Auth accounts (created via the admin API, listed here for reference):
--   demo@poolproof.app / poolproof-demo            role: demo  (walkthrough)
--   marcus@bluewaterpools.com / bluewater-crew     role: crew
--   diane@bluewaterpools.com / bluewater-owner     role: owner
--   denise.harper@example.com / poolproof-customer role: customer
-- Email autoconfirm is enabled; self-serve sign-ups become customers.
