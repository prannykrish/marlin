// Sync engine. Offline-first: every write lands in SQLite instantly and is
// journaled to sync_queue. This loop drains the queue whenever we're
// "online" — in demo mode that's a simulated connection (toggle it from the
// SyncPill to show the queue building up and flushing).
//
// With EXPO_PUBLIC_SUPABASE_URL / _ANON_KEY set (see .env.example), the drain
// becomes real: each op mirrors its local row to Supabase, and job.finish
// invokes the `send-report` edge function, which emails the report via
// Resend. Without keys, the simulated network keeps the demo self-contained.

import { getDb, loadDay, markOpsSynced, pendingSyncCount, rawRow, unsyncedOps, type SyncOp } from './db';
import { buildReportHtml } from './report-html';
import { backendConfigured, supabase } from './supabase';
import { COMPANY } from './types';

export { backendConfigured };

export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? null;
/** If set, every report email goes here instead of the (fake) customer address. */
export const REPORT_TO_OVERRIDE = process.env.EXPO_PUBLIC_REPORT_TO ?? null;

function client() {
  if (!supabase) throw new Error('backend not configured');
  return supabase;
}

/** Data URIs stay on-device (demo photos); real file:// shots need a Storage
 * upload before the uri is shareable — tracked as a TODO below. */
function pushableUri(uri: string): string {
  if (uri.startsWith('data:') || uri.startsWith('demo:')) return 'inline-demo-photo';
  // TODO(storage): upload file:// captures to Supabase Storage, return public URL.
  return uri;
}

/** Emails need hosted images — Gmail strips data: URIs. Demo photos are
 * pre-uploaded to the public `report-photos` bucket (see README). */
export function emailPhotoUrl(uri: string): string {
  if (uri.startsWith('demo:')) {
    return `${SUPABASE_URL}/storage/v1/object/public/report-photos/${uri.slice(5)}.jpg`;
  }
  // TODO(storage): real camera shots need an upload first; until then they
  // render in-app but not in the email.
  return uri;
}

async function upsert(table: string, row: Record<string, unknown>) {
  const { error } = await client().from(table).upsert(row);
  if (error) throw new Error(`${table}: ${error.message}`);
}

async function pushOp(op: SyncOp): Promise<void> {
  const p = JSON.parse(op.payload);
  switch (op.op) {
    case 'task.update': {
      const row = rawRow<Record<string, unknown>>('tasks', p.taskId);
      if (row) await upsert('tasks', row);
      break;
    }
    case 'reading.set': {
      const row = getDb().getFirstSync<Record<string, unknown>>(
        'SELECT * FROM readings WHERE job_id = ? AND kind = ?', [p.jobId, p.kind]
      );
      if (row) await upsert('readings', row);
      break;
    }
    case 'photo.add': {
      const row = rawRow<Record<string, unknown> & { uri: string }>('photos', p.id);
      if (row) await upsert('photos', { ...row, uri: pushableUri(row.uri) });
      break;
    }
    case 'photo.remove': {
      const { error } = await client().from('photos').delete().eq('id', p.photoId);
      if (error) throw new Error(error.message);
      break;
    }
    case 'issue.add':
    case 'issue.update': {
      const row = rawRow<Record<string, unknown> & { photo_uri: string | null }>(
        'issues', p.id ?? p.issueId
      );
      if (row) await upsert('issues', { ...row, photo_uri: row.photo_uri ? pushableUri(row.photo_uri) : null });
      break;
    }
    case 'job.book': {
      const job = rawRow<Record<string, unknown>>('jobs', p.jobId);
      if (job) await upsert('jobs', job);
      const cust = rawRow<Record<string, unknown>>('customers', p.customerId);
      if (cust) await upsert('customers', cust);
      break;
    }
    case 'job.start':
    case 'job.finish': {
      const row = rawRow<Record<string, unknown> & { date: string; id: string }>('jobs', p.jobId);
      if (row) await upsert('jobs', row);
      if (op.op === 'job.finish' && row) {
        const details = loadDay(row.date).find((d) => d.job.id === row.id);
        if (details) {
          const { error } = await client().functions.invoke('send-report', {
            body: {
              to: REPORT_TO_OVERRIDE ?? details.customer.email,
              subject: 'Your pool was serviced today',
              html: buildReportHtml(details, { resolvePhoto: emailPhotoUrl }),
            },
          });
          if (error) throw new Error(`send-report: ${error.message}`);
        }
      }
      break;
    }
    default:
      // Unknown op (from an older build): drop it rather than wedge the queue.
      break;
  }
}

/**
 * Push up to `limit` queued ops. Returns how many were confirmed.
 * With `simulate` (the shared demo account, or no backend configured) the
 * queue drains locally with fake latency: no cloud writes, no emails. Anyone
 * can hammer the demo account without side effects.
 */
export async function pushBatch(limit = 4, simulate = false): Promise<number> {
  const ops = unsyncedOps(limit);
  if (ops.length === 0) return 0;

  if (simulate || !backendConfigured) {
    // Simulated network: small latency, then the ops are "accepted".
    await new Promise((r) => setTimeout(r, 350 + Math.random() * 500));
    markOpsSynced(ops.map((o) => o.id));
    return ops.length;
  }

  const confirmed: number[] = [];
  for (const op of ops) {
    try {
      await pushOp(op);
      confirmed.push(op.id);
    } catch (e) {
      // Leave the op unsynced; the loop retries next tick. Ops are ordered,
      // so stop at the first failure to preserve causality.
      console.warn('[sync] push failed, will retry:', op.op, e);
      break;
    }
  }
  markOpsSynced(confirmed);
  return confirmed.length;
}

type SyncTick = (pending: number) => void;

let timer: ReturnType<typeof setInterval> | null = null;
let draining = false;

/** Start the background drain loop. Safe to call more than once. */
export function startSyncLoop(
  isOnline: () => boolean,
  simulateOnly: () => boolean,
  onTick: SyncTick
) {
  if (timer) return;
  timer = setInterval(async () => {
    if (draining || !isOnline()) return;
    if (pendingSyncCount() === 0) return;
    draining = true;
    try {
      await pushBatch(4, simulateOnly());
      onTick(pendingSyncCount());
    } finally {
      draining = false;
    }
  }, 2500);
}
