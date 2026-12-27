import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { HttpError } from './errors.ts';
import type { JobInput } from './jobInput.ts';

/** The steps of every job, in order. A job with no step done yet is simply booked. */
export const STEPS = ['on_the_way', 'loading', 'in_transit', 'unloading', 'completed'] as const;
export type Step = (typeof STEPS)[number];

/** The truck's position is stored and shown to the customer only while it is driving for them. */
const DRIVING_STEPS: readonly (Step | null)[] = ['on_the_way', 'in_transit'];

type JobRow = JobInput & {
  id: number;
  token: string;
  truckLat: number | null;
  truckLng: number | null;
  truckAt: string | null;
};

export type Job = JobRow & {
  steps: { step: Step; at: string | null }[];
  currentStep: Step | null;
  nextStep: Step | null;
  driving: boolean;
};

const INPUT_COLUMNS = [
  'customerName', 'phone', 'email', 'language', 'jobType', 'date', 'time', 'crew', 'vehicle',
  'description', 'items', 'notes',
  'pickupAddress', 'pickupAccess', 'pickupLat', 'pickupLng',
  'deliveryAddress', 'deliveryAccess', 'deliveryLat', 'deliveryLng',
] as const satisfies readonly (keyof JobInput)[];

export class Jobs {
  private db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
    db.exec(`
      CREATE TABLE IF NOT EXISTS jobs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        token TEXT NOT NULL UNIQUE,
        customerName TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL, language TEXT NOT NULL,
        jobType TEXT NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL,
        crew TEXT NOT NULL, vehicle TEXT NOT NULL,
        description TEXT NOT NULL, items TEXT NOT NULL, notes TEXT NOT NULL,
        pickupAddress TEXT NOT NULL, pickupAccess TEXT NOT NULL, pickupLat REAL NOT NULL, pickupLng REAL NOT NULL,
        deliveryAddress TEXT NOT NULL, deliveryAccess TEXT NOT NULL, deliveryLat REAL NOT NULL, deliveryLng REAL NOT NULL,
        truckLat REAL, truckLng REAL, truckAt TEXT
      ) STRICT;
      CREATE TABLE IF NOT EXISTS steps (
        jobId INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
        step TEXT NOT NULL,
        at TEXT NOT NULL,
        PRIMARY KEY (jobId, step)
      ) STRICT;
    `);
  }

  list(): Job[] {
    const rows = this.db.prepare('SELECT * FROM jobs ORDER BY date, time').all() as JobRow[];
    return rows.map((row) => this.withSteps(row));
  }

  get(id: number): Job {
    return this.found(this.db.prepare('SELECT * FROM jobs WHERE id = ?').get(id));
  }

  getByToken(token: string): Job {
    return this.found(this.db.prepare('SELECT * FROM jobs WHERE token = ?').get(token));
  }

  create(input: JobInput): Job {
    const names = INPUT_COLUMNS.join(', ');
    const marks = INPUT_COLUMNS.map(() => '?').join(', ');
    const { lastInsertRowid } = this.db
      .prepare(`INSERT INTO jobs (token, ${names}) VALUES (?, ${marks})`)
      .run(randomBytes(16).toString('base64url'), ...INPUT_COLUMNS.map((c) => input[c]));
    return this.get(Number(lastInsertRowid));
  }

  update(id: number, input: JobInput): Job {
    const assignments = INPUT_COLUMNS.map((c) => `${c} = ?`).join(', ');
    this.db.prepare(`UPDATE jobs SET ${assignments} WHERE id = ?`).run(...INPUT_COLUMNS.map((c) => input[c]), id);
    return this.get(id);
  }

  remove(id: number): void {
    this.get(id);
    this.db.prepare('DELETE FROM jobs WHERE id = ?').run(id);
  }

  /** Marks `step` done. It must be the job's next step, so a double tap cannot skip one. */
  complete(id: number, step: unknown): Job {
    const job = this.get(id);
    if (!job.nextStep || job.nextStep !== step) throw new HttpError(409, 'This job has already moved on. Reload it.');
    this.db.prepare('INSERT INTO steps (jobId, step, at) VALUES (?, ?, ?)').run(id, job.nextStep, new Date().toISOString());
    this.clearTruck(id);
    return this.get(id);
  }

  /** Takes back `step`. It must be the job's current step. */
  undo(id: number, step: unknown): Job {
    const job = this.get(id);
    if (!job.currentStep || job.currentStep !== step) throw new HttpError(409, 'This job has already moved on. Reload it.');
    this.db.prepare('DELETE FROM steps WHERE jobId = ? AND step = ?').run(id, job.currentStep);
    this.clearTruck(id);
    return this.get(id);
  }

  setTruck(id: number, lat: number, lng: number): Job {
    if (!this.get(id).driving) throw new HttpError(409, 'The truck is not driving for this job right now.');
    this.db.prepare('UPDATE jobs SET truckLat = ?, truckLng = ?, truckAt = ? WHERE id = ?').run(lat, lng, new Date().toISOString(), id);
    return this.get(id);
  }

  private clearTruck(id: number): void {
    this.db.prepare('UPDATE jobs SET truckLat = NULL, truckLng = NULL, truckAt = NULL WHERE id = ?').run(id);
  }

  private found(row: unknown): Job {
    if (!row) throw new HttpError(404, 'Job not found');
    return this.withSteps(row as JobRow);
  }

  private withSteps(row: JobRow): Job {
    const done = this.db.prepare('SELECT step, at FROM steps WHERE jobId = ?').all(row.id) as { step: Step; at: string }[];
    const currentStep = STEPS[done.length - 1] ?? null;
    return {
      ...row,
      steps: STEPS.map((step) => ({ step, at: done.find((d) => d.step === step)?.at ?? null })),
      currentStep,
      nextStep: STEPS[done.length] ?? null,
      driving: DRIVING_STEPS.includes(currentStep),
    };
  }
}
