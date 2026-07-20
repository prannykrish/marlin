import type { SQLiteDatabase } from 'expo-sqlite';

// Demo day: Marcus is mid-route. Three stops done, one in progress (Harper —
// the 30-second demo arc lives there), four ahead. Sofia's route makes the
// owner board look like a real two-truck day.

export const DEMO_TECH_CREW = 't-marcus';
export const DEMO_TECH_2 = 't-sofia';

export function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Today at hh:mm local, as ISO string. */
function at(h: number, m: number): string {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

/** Relative to seed time, so in-progress jobs always show believable
 * on-site durations no matter when the demo day gets rebuilt. */
function minsAgo(m: number): string {
  return new Date(Date.now() - m * 60000).toISOString();
}

export const STANDARD_TASKS = [
  'Skim surface',
  'Brush walls & steps',
  'Empty skimmer baskets',
  'Vacuum pool floor',
  'Check filter pressure',
  'Test & balance water',
];

export function seedDemoData(d: SQLiteDatabase) {
  const date = todayStr();

  STANDARD_TASKS.forEach((label, i) => {
    d.runSync('INSERT INTO task_templates (id, label, sort) VALUES (?, ?, ?)', [`tt-${i}`, label, i]);
  });

  d.runSync('INSERT INTO techs (id, name, initials) VALUES (?, ?, ?)', [DEMO_TECH_CREW, 'Marcus Rivera', 'MR']);
  d.runSync('INSERT INTO techs (id, name, initials) VALUES (?, ?, ?)', [DEMO_TECH_2, 'Sofia Chen', 'SC']);

  type C = [id: string, name: string, email: string, address: string, gate: string | null, pet: string | null, notes: string | null];
  const customers: C[] = [
    ['c-alvarez', 'Maria Alvarez', 'maria.alvarez@example.com', '4712 Cedar Bend Dr', '2481', null, null],
    ['c-whitfield', 'James Whitfield', 'jwhitfield@example.com', '308 Lakeshore Ct', null, null, 'Key under the blue planter for equipment shed'],
    ['c-nguyen', 'Lan Nguyen', 'lan.nguyen@example.com', '1155 Travis Heights Blvd', '0977', 'Cat may slip out, close the gate fast', null],
    ['c-harper', 'Denise Harper', 'denise.h@example.com', '2210 Bluff Springs Rd', '5590', 'Dog: Biscuit, friendly lab, loves everyone', null],
    ['c-castillo', 'Rob Castillo', 'rcastillo@example.com', '901 Manchaca Village Way', '4482', null, 'Spa on separate valve, check both'],
    ['c-bennett', 'Karen Bennett', 'kbennett@example.com', '77 Escarpment Terrace', '7710', 'German shepherd, owner keeps him inside. Text on arrival', 'Enter through side gate ONLY'],
    ['c-orourke', "Pat O'Rourke", 'pat.orourke@example.com', '5502 Barton Hollow', null, null, 'Skimmer lid cracked, replacement is on the truck'],
    ['c-patel', 'Anish Patel', 'anish.patel@example.com', '1620 Zilker Park View', '2296', null, null],
    // Sofia's route
    ['c-kim', 'Grace Kim', 'grace.kim@example.com', '410 Windsor Rd', '1200', null, null],
    ['c-lopez', 'Danny Lopez', 'dlopez@example.com', '88 Pemberton Pl', null, 'Dog: two corgis, harmless chaos', null],
    ['c-frank', 'Susan Frank', 'sfrank@example.com', '2901 Exposition Blvd', '6644', null, null],
    ['c-meyer', 'Tom Meyer', 'tmeyer@example.com', '515 Deep Eddy Ave', null, null, 'Pool cover: fold onto the deck rack'],
    ['c-osei', 'Ama Osei', 'ama.osei@example.com', '1201 Enfield Rd', '3030', null, null],
  ];
  for (const c of customers) {
    d.runSync('INSERT INTO customers (id, name, email, address, gate_code, pet_note, notes) VALUES (?, ?, ?, ?, ?, ?, ?)', c);
  }

  type J = {
    id: string; cust: string; tech: string; order: number; window: string;
    status: 'upcoming' | 'in_progress' | 'done';
    started?: string; finished?: string;
    tasksDone?: number; // how many of the 6 standard tasks are checked
    readings?: { ph?: number; chlorine?: number; alkalinity?: number };
    photos?: [kind: 'before' | 'after', uri: string, taken: string][];
  };

  const jobs: J[] = [
    {
      id: 'j-alvarez', cust: 'c-alvarez', tech: DEMO_TECH_CREW, order: 1, window: '8:00 – 8:45 AM',
      status: 'done', started: at(8, 4), finished: at(8, 31), tasksDone: 6,
      readings: { ph: 7.4, chlorine: 2.0, alkalinity: 100 },
      photos: [['before', 'demo:before-1', at(8, 5)], ['after', 'demo:after-1', at(8, 29)]],
    },
    {
      id: 'j-whitfield', cust: 'c-whitfield', tech: DEMO_TECH_CREW, order: 2, window: '8:45 – 9:30 AM',
      status: 'done', started: at(8, 51), finished: at(9, 14), tasksDone: 6,
      readings: { ph: 7.6, chlorine: 1.5, alkalinity: 110 },
      photos: [['before', 'demo:before-2', at(8, 52)], ['after', 'demo:after-2', at(9, 12)]],
    },
    {
      id: 'j-nguyen', cust: 'c-nguyen', tech: DEMO_TECH_CREW, order: 3, window: '9:30 – 10:15 AM',
      status: 'done', started: at(9, 33), finished: at(10, 2), tasksDone: 6,
      readings: { ph: 7.3, chlorine: 2.5, alkalinity: 90 },
      photos: [['before', 'demo:before-3', at(9, 35)], ['after', 'demo:after-3', at(9, 58)]],
    },
    {
      // THE demo job: mostly done, two checkboxes + after photo + one reading away.
      id: 'j-harper', cust: 'c-harper', tech: DEMO_TECH_CREW, order: 4, window: '10:15 – 11:00 AM',
      status: 'in_progress', started: minsAgo(26), tasksDone: 4,
      readings: { ph: 7.4, chlorine: 2.0 },
      photos: [['before', 'demo:before-1', at(10, 24)]],
    },
    { id: 'j-castillo', cust: 'c-castillo', tech: DEMO_TECH_CREW, order: 5, window: '11:00 – 11:45 AM', status: 'upcoming' },
    { id: 'j-bennett', cust: 'c-bennett', tech: DEMO_TECH_CREW, order: 6, window: '11:45 – 12:30 PM', status: 'upcoming' },
    { id: 'j-orourke', cust: 'c-orourke', tech: DEMO_TECH_CREW, order: 7, window: '1:00 – 1:45 PM', status: 'upcoming' },
    { id: 'j-patel', cust: 'c-patel', tech: DEMO_TECH_CREW, order: 8, window: '1:45 – 2:30 PM', status: 'upcoming' },
    // Sofia
    {
      id: 'j-kim', cust: 'c-kim', tech: DEMO_TECH_2, order: 1, window: '8:00 – 8:45 AM',
      status: 'done', started: at(8, 2), finished: at(8, 27), tasksDone: 6,
      readings: { ph: 7.5, chlorine: 2.0, alkalinity: 100 },
      photos: [['before', 'demo:before-2', at(8, 3)], ['after', 'demo:after-2', at(8, 25)]],
    },
    {
      id: 'j-lopez', cust: 'c-lopez', tech: DEMO_TECH_2, order: 2, window: '8:45 – 9:30 AM',
      status: 'done', started: at(8, 55), finished: at(9, 21), tasksDone: 6,
      readings: { ph: 7.2, chlorine: 3.0, alkalinity: 80 },
      photos: [['before', 'demo:before-3', at(8, 56)], ['after', 'demo:after-1', at(9, 19)]],
    },
    {
      id: 'j-frank', cust: 'c-frank', tech: DEMO_TECH_2, order: 3, window: '9:30 – 10:15 AM',
      status: 'in_progress', started: minsAgo(12), tasksDone: 3,
      readings: { ph: 7.6 },
      photos: [['before', 'demo:before-1', at(10, 7)]],
    },
    { id: 'j-meyer', cust: 'c-meyer', tech: DEMO_TECH_2, order: 4, window: '10:15 – 11:00 AM', status: 'upcoming' },
    { id: 'j-osei', cust: 'c-osei', tech: DEMO_TECH_2, order: 5, window: '11:00 – 11:45 AM', status: 'upcoming' },
  ];

  for (const j of jobs) {
    d.runSync(
      'INSERT INTO jobs (id, customer_id, tech_id, date, route_order, window, status, started_at, finished_at, report_sent_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [j.id, j.cust, j.tech, date, j.order, j.window, j.status, j.started ?? null, j.finished ?? null, j.finished ?? null]
    );
    STANDARD_TASKS.forEach((label, i) => {
      d.runSync('INSERT INTO tasks (id, job_id, label, sort, done) VALUES (?, ?, ?, ?, ?)',
        [`t-${j.id}-${i}`, j.id, label, i, i < (j.tasksDone ?? 0) ? 1 : 0]);
    });
    if (j.readings) {
      for (const [kind, value] of Object.entries(j.readings)) {
        d.runSync('INSERT INTO readings (id, job_id, kind, value) VALUES (?, ?, ?, ?)',
          [`rd-${j.id}-${kind}`, j.id, kind, value]);
      }
    }
    for (const [kind, uri, taken] of j.photos ?? []) {
      d.runSync('INSERT INTO photos (id, job_id, kind, uri, created_at) VALUES (?, ?, ?, ?, ?)',
        [`ph-${j.id}-${kind}`, j.id, kind, uri, taken]);
    }
  }

  // Field-flagged issue on a finished stop: the upsell pipeline in action.
  d.runSync(
    'INSERT INTO issues (id, job_id, tag, note, photo_uri, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ['is-nguyen-1', 'j-nguyen', 'Equipment',
      'Filter tank fitting is weeping at the manifold. Still running but it will fail. Recommend replacing the fitting this month.',
      'demo:issue-1', 'open', at(9, 51)]
  );
  d.runSync(
    'INSERT INTO issues (id, job_id, tag, note, photo_uri, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ['is-lopez-1', 'j-lopez', 'Crack / tile',
      'Two waterline tiles loose near the steps. Quoted last month, customer approved. Scheduling repair.',
      'demo:issue-2', 'handled', at(9, 10)]
  );

  // Freshness stamps: seed date decides daily reseeds, last_activity decides
  // whether an idle demo session gets swept (see db.isStale).
  d.runSync('INSERT INTO meta (key, value) VALUES (?, ?)', ['seed_date', date]);
  d.runSync('INSERT INTO meta (key, value) VALUES (?, ?)', ['last_activity', new Date().toISOString()]);

  // A couple of already-synced ops so the sync log doesn't start empty.
  d.runSync('INSERT INTO sync_queue (op, payload, created_at, synced) VALUES (?, ?, ?, 1)',
    ['job.finish', JSON.stringify({ jobId: 'j-nguyen' }), at(10, 2)]);
  d.runSync('INSERT INTO sync_queue (op, payload, created_at, synced) VALUES (?, ?, ?, 1)',
    ['job.start', JSON.stringify({ jobId: 'j-harper' }), at(10, 22)]);
}
