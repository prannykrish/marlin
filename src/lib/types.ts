export type Role = 'crew' | 'owner' | 'customer';

export type JobStatus = 'upcoming' | 'in_progress' | 'done';
export type PhotoKind = 'before' | 'after' | 'issue';
export type IssueStatus = 'open' | 'handled';

export const ISSUE_TAGS = ['Equipment', 'Leak', 'Crack / tile', 'Green water', 'Other'] as const;
export type IssueTag = (typeof ISSUE_TAGS)[number];

export interface Tech {
  id: string;
  name: string;
  initials: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  address: string;
  gateCode: string | null;
  petNote: string | null;
  notes: string | null;
}

export interface Job {
  id: string;
  customerId: string;
  techId: string;
  date: string; // YYYY-MM-DD
  routeOrder: number;
  window: string; // e.g. "8:00 – 8:30 AM"
  status: JobStatus;
  startedAt: string | null; // ISO
  finishedAt: string | null;
  reportSentAt: string | null;
}

export interface Task {
  id: string;
  jobId: string;
  label: string;
  sort: number;
  done: boolean;
}

/** The owner-editable master checklist; upcoming jobs copy from it. */
export interface TaskTemplate {
  id: string;
  label: string;
  sort: number;
}

export type ReadingKind = 'ph' | 'chlorine' | 'alkalinity';

export interface Reading {
  id: string;
  jobId: string;
  kind: ReadingKind;
  value: number | null;
}

export interface Photo {
  id: string;
  jobId: string;
  kind: PhotoKind;
  uri: string; // 'demo:*' key, file:// path, or data: URI
  createdAt: string;
}

export interface Issue {
  id: string;
  jobId: string;
  tag: IssueTag;
  note: string;
  photoUri: string | null;
  status: IssueStatus;
  createdAt: string;
}

/** Everything a screen needs to render one stop. */
export interface JobDetails {
  job: Job;
  customer: Customer;
  tech: Tech;
  tasks: Task[];
  readings: Reading[];
  photos: Photo[];
  issues: Issue[];
}

export interface ReadingSpec {
  kind: ReadingKind;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  start: number;
  decimals: number;
}

export const READING_SPECS: ReadingSpec[] = [
  { kind: 'ph', label: 'pH', unit: '', min: 7.2, max: 7.8, step: 0.1, start: 7.5, decimals: 1 },
  { kind: 'chlorine', label: 'Free chlorine', unit: 'ppm', min: 1, max: 3, step: 0.5, start: 2, decimals: 1 },
  { kind: 'alkalinity', label: 'Alkalinity', unit: 'ppm', min: 80, max: 120, step: 10, start: 100, decimals: 0 },
];

export function readingSpec(kind: ReadingKind): ReadingSpec {
  return READING_SPECS.find((s) => s.kind === kind)!;
}

export function readingInRange(kind: ReadingKind, value: number): boolean {
  const s = readingSpec(kind);
  return value >= s.min && value <= s.max;
}

/** The demo pool company PoolProof is white-labeled for. */
export const COMPANY = {
  name: 'Bluewater Pool Care',
  phone: '(512) 555-0138',
  email: 'hello@bluewaterpools.com',
  city: 'Austin, TX',
} as const;
