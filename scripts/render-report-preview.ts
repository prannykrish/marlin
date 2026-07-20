// Renders the customer report for the seeded Alvarez job to report-preview.html
// so the email design can be checked in a browser without a device.
import { writeFileSync } from 'fs';
import { buildReportHtml } from '../src/lib/report-html';
import type { JobDetails } from '../src/lib/types';

const at = (h: number, m: number) => {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

const details: JobDetails = {
  job: {
    id: 'j-alvarez', customerId: 'c-alvarez', techId: 't-marcus',
    date: '2026-07-18', routeOrder: 1, window: '8:00 – 8:45 AM',
    status: 'done', startedAt: at(8, 4), finishedAt: at(8, 31), reportSentAt: at(8, 31),
  },
  customer: {
    id: 'c-alvarez', name: 'Maria Alvarez', email: 'maria.alvarez@example.com',
    address: '4712 Cedar Bend Dr', gateCode: '2481', petNote: null, notes: null,
  },
  tech: { id: 't-marcus', name: 'Marcus Rivera', initials: 'MR' },
  tasks: [
    'Skim surface', 'Brush walls & steps', 'Empty skimmer baskets',
    'Vacuum pool floor', 'Check filter pressure', 'Test & balance water',
  ].map((label, i) => ({ id: `t${i}`, jobId: 'j-alvarez', label, sort: i, done: true })),
  readings: [
    { id: 'r1', jobId: 'j-alvarez', kind: 'ph', value: 7.4 },
    { id: 'r2', jobId: 'j-alvarez', kind: 'chlorine', value: 2.0 },
    { id: 'r3', jobId: 'j-alvarez', kind: 'alkalinity', value: 100 },
  ],
  photos: [
    { id: 'p1', jobId: 'j-alvarez', kind: 'before', uri: 'demo:before-1', createdAt: at(8, 5) },
    { id: 'p2', jobId: 'j-alvarez', kind: 'after', uri: 'demo:after-1', createdAt: at(8, 29) },
  ],
  issues: [
    {
      id: 'i1', jobId: 'j-alvarez', tag: 'Equipment',
      note: 'Pump housing is cracked at the seam and weeping. Still running but will fail — recommend replacement this month.',
      photoUri: 'demo:issue-1', status: 'open', createdAt: at(8, 20),
    },
  ],
};

// HOSTED=1 renders with Supabase-hosted photo URLs (what real emails use —
// Gmail strips data: URIs) instead of inline data URIs.
const hosted = process.env.HOSTED === '1';
const base = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const html = buildReportHtml(
  details,
  hosted
    ? { resolvePhoto: (uri) => uri.startsWith('demo:')
        ? `${base}/storage/v1/object/public/report-photos/${uri.slice(5)}.png`
        : uri }
    : {}
);
writeFileSync('report-preview.html', html);
console.log('OK — wrote report-preview.html,', (html.length / 1024).toFixed(0), 'KB', hosted ? '(hosted photos)' : '(inline photos)');
