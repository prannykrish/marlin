import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import { seedDemoData, STANDARD_TASKS, todayStr } from './seed';
import type {
  Customer, Issue, IssueStatus, IssueTag, Job, JobDetails, JobStatus,
  Photo, PhotoKind, Reading, ReadingKind, Task, TaskTemplate, Tech,
} from './types';

// Offline is the baseline: SQLite on-device is the source of truth for every
// read and write. The sync queue (see sync.ts) drains to the backend whenever
// a connection exists — the crew never waits on the network.

let db: SQLiteDatabase | null = null;

export function getDb(): SQLiteDatabase {
  if (!db) {
    db = openDatabaseSync('marlin.db');
    migrate(db);
  }
  return db;
}

function migrate(d: SQLiteDatabase) {
  d.execSync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS techs (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, initials TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL,
      address TEXT NOT NULL, gate_code TEXT, pet_note TEXT, notes TEXT
    );
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY, customer_id TEXT NOT NULL, tech_id TEXT NOT NULL,
      date TEXT NOT NULL, route_order INTEGER NOT NULL, window TEXT NOT NULL,
      status TEXT NOT NULL, started_at TEXT, finished_at TEXT, report_sent_at TEXT
    );
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY, job_id TEXT NOT NULL, label TEXT NOT NULL,
      sort INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS readings (
      id TEXT PRIMARY KEY, job_id TEXT NOT NULL, kind TEXT NOT NULL, value REAL
    );
    CREATE TABLE IF NOT EXISTS photos (
      id TEXT PRIMARY KEY, job_id TEXT NOT NULL, kind TEXT NOT NULL,
      uri TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS issues (
      id TEXT PRIMARY KEY, job_id TEXT NOT NULL, tag TEXT NOT NULL,
      note TEXT NOT NULL, photo_uri TEXT, status TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sync_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT, op TEXT NOT NULL,
      payload TEXT NOT NULL, created_at TEXT NOT NULL, synced INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY, value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS task_templates (
      id TEXT PRIMARY KEY, label TEXT NOT NULL, sort INTEGER NOT NULL
    );
  `);
  const row = d.getFirstSync<{ n: number }>('SELECT COUNT(*) AS n FROM techs');
  if (!row || row.n === 0) seedDemoData(d);
  // Backfill for installs that predate the editable checklist.
  const tpl = d.getFirstSync<{ n: number }>('SELECT COUNT(*) AS n FROM task_templates');
  if (!tpl || tpl.n === 0) {
    STANDARD_TASKS.forEach((label, i) => {
      d.runSync('INSERT INTO task_templates (id, label, sort) VALUES (?, ?, ?)', [`tt-${i}`, label, i]);
    });
  }
}

/** Wipe and reseed — the "Reset demo" button. */
export function resetDemo() {
  const d = getDb();
  d.execSync(
    'DELETE FROM techs; DELETE FROM customers; DELETE FROM jobs; DELETE FROM tasks;' +
    'DELETE FROM readings; DELETE FROM photos; DELETE FROM issues; DELETE FROM sync_queue;' +
    'DELETE FROM meta; DELETE FROM task_templates;'
  );
  seedDemoData(d);
}

// ---------- demo freshness ----------
// The seed stamps its date; every local write bumps last_activity. A demo
// session that sat idle for 30 minutes (someone else's leftovers) or that was
// seeded on a previous day reseeds itself on the next launch/foreground.
// Nobody actively mid-demo is ever yanked: their taps keep last_activity hot.

const STALE_AFTER_MS = 30 * 60 * 1000;

function metaGet(key: string): string | null {
  return getDb().getFirstSync<{ value: string }>(
    'SELECT value FROM meta WHERE key = ?', [key]
  )?.value ?? null;
}

export function touchActivity() {
  getDb().runSync(
    'INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    ['last_activity', new Date().toISOString()]
  );
}

/** True when the local day should be rebuilt before showing it to anyone. */
export function isStale(demoSession: boolean): boolean {
  const seedDate = metaGet('seed_date');
  if (!seedDate) return true;
  // A day seeded before today is stale for every role: the route would be empty.
  if (seedDate !== todayStr()) return true;
  if (!demoSession) return false;
  const last = metaGet('last_activity');
  return !last || Date.now() - Date.parse(last) > STALE_AFTER_MS;
}

// ---------- row mappers ----------

type JobRow = {
  id: string; customer_id: string; tech_id: string; date: string;
  route_order: number; window: string; status: string;
  started_at: string | null; finished_at: string | null; report_sent_at: string | null;
};
type CustomerRow = {
  id: string; name: string; email: string; address: string;
  gate_code: string | null; pet_note: string | null; notes: string | null;
};
type TaskRow = { id: string; job_id: string; label: string; sort: number; done: number };
type ReadingRow = { id: string; job_id: string; kind: string; value: number | null };
type PhotoRow = { id: string; job_id: string; kind: string; uri: string; created_at: string };
type IssueRow = {
  id: string; job_id: string; tag: string; note: string;
  photo_uri: string | null; status: string; created_at: string;
};

const toJob = (r: JobRow): Job => ({
  id: r.id, customerId: r.customer_id, techId: r.tech_id, date: r.date,
  routeOrder: r.route_order, window: r.window, status: r.status as JobStatus,
  startedAt: r.started_at, finishedAt: r.finished_at, reportSentAt: r.report_sent_at,
});
const toCustomer = (r: CustomerRow): Customer => ({
  id: r.id, name: r.name, email: r.email, address: r.address,
  gateCode: r.gate_code, petNote: r.pet_note, notes: r.notes,
});
const toTask = (r: TaskRow): Task => ({
  id: r.id, jobId: r.job_id, label: r.label, sort: r.sort, done: r.done === 1,
});
const toReading = (r: ReadingRow): Reading => ({
  id: r.id, jobId: r.job_id, kind: r.kind as ReadingKind, value: r.value,
});
const toPhoto = (r: PhotoRow): Photo => ({
  id: r.id, jobId: r.job_id, kind: r.kind as PhotoKind, uri: r.uri, createdAt: r.created_at,
});
const toIssue = (r: IssueRow): Issue => ({
  id: r.id, jobId: r.job_id, tag: r.tag as IssueTag, note: r.note,
  photoUri: r.photo_uri, status: r.status as IssueStatus, createdAt: r.created_at,
});

// ---------- reads ----------

export function loadDay(date: string): JobDetails[] {
  const d = getDb();
  const jobs = d.getAllSync<JobRow>(
    'SELECT * FROM jobs WHERE date = ? ORDER BY tech_id, route_order', [date]
  );
  return jobs.map((j) => {
    const customer = d.getFirstSync<CustomerRow>('SELECT * FROM customers WHERE id = ?', [j.customer_id])!;
    const tech = d.getFirstSync<Tech>('SELECT * FROM techs WHERE id = ?', [j.tech_id])!;
    return {
      job: toJob(j),
      customer: toCustomer(customer),
      tech,
      tasks: d.getAllSync<TaskRow>('SELECT * FROM tasks WHERE job_id = ? ORDER BY sort', [j.id]).map(toTask),
      readings: d.getAllSync<ReadingRow>('SELECT * FROM readings WHERE job_id = ?', [j.id]).map(toReading),
      photos: d.getAllSync<PhotoRow>('SELECT * FROM photos WHERE job_id = ? ORDER BY created_at', [j.id]).map(toPhoto),
      issues: d.getAllSync<IssueRow>('SELECT * FROM issues WHERE job_id = ? ORDER BY created_at', [j.id]).map(toIssue),
    };
  });
}

export function pendingSyncCount(): number {
  return getDb().getFirstSync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM sync_queue WHERE synced = 0'
  )!.n;
}

// ---------- writes (each one also enqueues a sync op) ----------

function enqueue(op: string, payload: unknown) {
  getDb().runSync(
    'INSERT INTO sync_queue (op, payload, created_at) VALUES (?, ?, ?)',
    [op, JSON.stringify(payload), new Date().toISOString()]
  );
  touchActivity();
}

export function setTaskDone(taskId: string, done: boolean) {
  getDb().runSync('UPDATE tasks SET done = ? WHERE id = ?', [done ? 1 : 0, taskId]);
  enqueue('task.update', { taskId, done });
}

export function setReadingValue(jobId: string, kind: ReadingKind, value: number) {
  const d = getDb();
  const existing = d.getFirstSync<ReadingRow>(
    'SELECT * FROM readings WHERE job_id = ? AND kind = ?', [jobId, kind]
  );
  if (existing) {
    d.runSync('UPDATE readings SET value = ? WHERE id = ?', [value, existing.id]);
  } else {
    d.runSync('INSERT INTO readings (id, job_id, kind, value) VALUES (?, ?, ?, ?)',
      [`rd-${jobId}-${kind}`, jobId, kind, value]);
  }
  enqueue('reading.set', { jobId, kind, value });
}

export function addPhoto(jobId: string, kind: PhotoKind, uri: string): Photo {
  const d = getDb();
  // A job has exactly one before and one after shot — retaking replaces it.
  if (kind !== 'issue') {
    d.runSync('DELETE FROM photos WHERE job_id = ? AND kind = ?', [jobId, kind]);
  }
  const photo: Photo = {
    id: `ph-${jobId}-${kind}-${Date.now()}`,
    jobId, kind, uri, createdAt: new Date().toISOString(),
  };
  d.runSync(
    'INSERT INTO photos (id, job_id, kind, uri, created_at) VALUES (?, ?, ?, ?, ?)',
    [photo.id, photo.jobId, photo.kind, photo.uri, photo.createdAt]
  );
  enqueue('photo.add', { ...photo, uri: uri.startsWith('data:') ? '<inline image>' : uri });
  return photo;
}

export function removePhoto(photoId: string) {
  getDb().runSync('DELETE FROM photos WHERE id = ?', [photoId]);
  enqueue('photo.remove', { photoId });
}

export function addIssue(jobId: string, tag: IssueTag, note: string, photoUri: string | null): Issue {
  const issue: Issue = {
    id: `is-${jobId}-${Date.now()}`,
    jobId, tag, note, photoUri, status: 'open', createdAt: new Date().toISOString(),
  };
  getDb().runSync(
    'INSERT INTO issues (id, job_id, tag, note, photo_uri, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [issue.id, issue.jobId, issue.tag, issue.note, issue.photoUri, issue.status, issue.createdAt]
  );
  enqueue('issue.add', { ...issue });
  return issue;
}

export function setIssueStatus(issueId: string, status: IssueStatus) {
  getDb().runSync('UPDATE issues SET status = ? WHERE id = ?', [status, issueId]);
  enqueue('issue.update', { issueId, status });
}

/**
 * Customer-side booking (demo persona: Denise Harper books an add-on deep
 * clean). Creates a normal job the crew will see on that day's route.
 */
export function bookJob(date: string, window: string, customerId = 'c-harper'): string {
  const d = getDb();
  const id = `j-book-${Date.now()}`;
  d.runSync(
    'INSERT INTO jobs (id, customer_id, tech_id, date, route_order, window, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, customerId, 't-marcus', date, 99, window, 'upcoming']
  );
  for (const t of taskTemplates()) {
    d.runSync('INSERT INTO tasks (id, job_id, label, sort, done) VALUES (?, ?, ?, ?, 0)',
      [`t-${id}-${t.id}`, id, t.label, t.sort]);
  }
  enqueue('job.book', { jobId: id, customerId, date, window });
  return id;
}

// ---------- owner-editable checklist template ----------
// The owner edits the master list; every job that hasn't started yet is
// rebuilt from it, so the crew sees the change on their very next stop.

export function taskTemplates(): TaskTemplate[] {
  return getDb().getAllSync<TaskTemplate>('SELECT * FROM task_templates ORDER BY sort');
}

function rebuildUpcomingTasks() {
  const d = getDb();
  const upcoming = d.getAllSync<{ id: string }>("SELECT id FROM jobs WHERE status = 'upcoming'");
  const tpl = taskTemplates();
  for (const j of upcoming) {
    d.runSync('DELETE FROM tasks WHERE job_id = ?', [j.id]);
    for (const t of tpl) {
      d.runSync('INSERT INTO tasks (id, job_id, label, sort, done) VALUES (?, ?, ?, ?, 0)',
        [`t-${j.id}-${t.id}`, j.id, t.label, t.sort]);
    }
  }
  touchActivity();
}

export function addTemplateTask(label: string) {
  const d = getDb();
  const max = d.getFirstSync<{ m: number | null }>('SELECT MAX(sort) AS m FROM task_templates')?.m ?? -1;
  d.runSync('INSERT INTO task_templates (id, label, sort) VALUES (?, ?, ?)',
    [`tt-${Date.now()}`, label, max + 1]);
  rebuildUpcomingTasks();
}

export function renameTemplateTask(id: string, label: string) {
  getDb().runSync('UPDATE task_templates SET label = ? WHERE id = ?', [label, id]);
  rebuildUpcomingTasks();
}

export function removeTemplateTask(id: string) {
  getDb().runSync('DELETE FROM task_templates WHERE id = ?', [id]);
  rebuildUpcomingTasks();
}

export function startJob(jobId: string) {
  const now = new Date().toISOString();
  getDb().runSync(
    "UPDATE jobs SET status = 'in_progress', started_at = ? WHERE id = ?", [now, jobId]
  );
  enqueue('job.start', { jobId, startedAt: now });
}

export function finishJob(jobId: string) {
  const now = new Date().toISOString();
  getDb().runSync(
    "UPDATE jobs SET status = 'done', finished_at = ?, report_sent_at = ? WHERE id = ?",
    [now, now, jobId]
  );
  // In production this op triggers the backend to render + email the report
  // (Supabase edge function -> Resend). In demo mode it simply syncs.
  enqueue('job.finish', { jobId, finishedAt: now });
}

export interface SyncOp {
  id: number;
  op: string;
  payload: string;
  createdAt: string;
}

export function unsyncedOps(limit: number): SyncOp[] {
  return getDb()
    .getAllSync<{ id: number; op: string; payload: string; created_at: string }>(
      'SELECT id, op, payload, created_at FROM sync_queue WHERE synced = 0 ORDER BY id LIMIT ?',
      [limit]
    )
    .map((r) => ({ id: r.id, op: r.op, payload: r.payload, createdAt: r.created_at }));
}

export function markOpsSynced(ids: number[]) {
  const d = getDb();
  for (const id of ids) d.runSync('UPDATE sync_queue SET synced = 1 WHERE id = ?', [id]);
}

// Raw-row getters used by the real sync push to mirror local state upstream.
export function rawRow<T>(table: string, id: string): T | null {
  return getDb().getFirstSync<T>(`SELECT * FROM ${table} WHERE id = ?`, [id]) ?? null;
}
