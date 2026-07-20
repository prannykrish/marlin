# PoolProof 💧

**Proof of service, delivered.** A field crew app for pool service companies —
the crew taps through their route with gloves on, and every finished job turns
into a polished report email the homeowner actually sees. Portfolio demo,
fully functional: real local database, real offline sync queue, real email
pipeline (Supabase + Resend) behind one env file.

## Run it

```bash
npm install
npm start          # scan the QR with Expo Go (quick dev loop)
```

### Installable builds (EAS)

The project is linked to EAS as `@step-technologies/marlin`. Build profiles
in `eas.json` bake in the Supabase env, so EAS builds are backend-connected
out of the box:

```bash
npx eas-cli build -p android --profile preview   # standalone APK for demos
npx eas-cli build -p ios --profile preview       # needs Apple Developer account
```

The preview APK is what you hand to a client's phone: PoolProof icon, no Expo Go
wrapper. Build artifacts and QR install links live at
https://expo.dev/accounts/step-technologies/projects/marlin/builds

No backend needed — demo mode is self-contained. Data seeds on first launch
to a day mid-route; **Reset demo data** on the login screen puts it back.

Preview the customer email in a browser without a device:

```bash
npm run report:preview     # writes report-preview.html
```

## The 30-second demo arc

1. Sign in as **Marcus (crew)** → the Today route, 3 of 8 done.
2. Open **Denise Harper** (in progress) — note the gate code and dog warning.
3. Tick the last two checklist items, set alkalinity with two taps, tap the
   **After** photo tile (demo mode stages the shot).
4. **Finish job** → time stamps itself, and the customer report renders —
   paper out of taps.
5. Switch to **Diane (owner)**: Harper just flipped green on the day board.
6. Open the **Issues** tab: the cracked pump Marcus flagged at Nguyen's,
   photo attached → **Draft quote**. Field problem → revenue pipeline.

Bonus beat: tap the **Synced ✓** pill to go "offline", do work, watch
"Offline · 4 saved" climb with zero spinners, tap again and watch it drain.

## Decision cards (why it's built this way)

- **The report is the real product** — customers never see the app; the email
  was designed first (`src/lib/report-html.ts`).
- **Built for gloves and glare** — 60px tap targets, photo-first, nothing to
  type in a backyard in July.
- **Offline isn't a feature, it's the baseline** — SQLite is the source of
  truth; sync happens whenever it can.
- **Photos over paragraphs** — before/after pictures settle disputes words
  can't.
- **A flagged issue becomes tomorrow's quote** — problems stop dying in the
  truck.
- **No customer app on purpose** — nobody installs an app for their pool guy.
- Deliberately excluded (sold as add-ons): payroll, GPS tracking, route
  optimization.

## Keeping the demo fresh

Three layers, so no visitor ever sees someone else's leftovers:

- **In-app, automatic**: the shared demo account reseeds to the mid-route day
  on every sign-in, whenever it wakes after 30 idle minutes, and on a new
  calendar day. Someone actively mid-demo is never interrupted (their taps
  keep the session hot).
- **On demand**: `npm run demo:reset` sweeps the cloud mirror tables and
  re-verifies all four showcase logins (needs `SUPABASE_SERVICE_ROLE_KEY`
  in `.env`). Run it before a pitch for a spotless dashboard.
- **Nightly**: a pg_cron job (`supabase/demo-reset.sql`) clears the mirror
  tables at 09:00 UTC.

## Going live (Supabase + Resend)

1. Create a Supabase project, run `supabase/migrations/0001_init.sql`.
2. `supabase functions deploy send-report` and set secrets:
   `RESEND_API_KEY`, `REPORT_FROM` (verified Resend sender).
3. `cp .env.example .env`, fill in the URL + anon key. Optionally set
   `EXPO_PUBLIC_REPORT_TO` to your own inbox so demo reports land there live.
4. Restart `npm start`. The same sync queue now mirrors to Supabase, and
   **Finish job** sends real email.

Remaining production items are marked `TODO` in code: upload real camera
shots to Supabase Storage, and replace the demo-only RLS policy with
per-company auth.

## Map

| | |
|---|---|
| `src/app/` | expo-router screens (crew, owner, report preview) |
| `src/lib/db.ts` | SQLite schema, data access, sync journal |
| `src/lib/seed.ts` | the demo day |
| `src/lib/sync.ts` | offline queue → simulated or real Supabase push |
| `src/lib/report-html.ts` | the customer email (email-safe HTML) |
| `src/lib/demo-photos.ts` | staged photos (regen: `node scripts/gen-demo-photos.js`) |
| `supabase/` | SQL migration + Resend edge function |
