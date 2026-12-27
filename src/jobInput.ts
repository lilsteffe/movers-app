import { HttpError } from './errors.ts';

export const JOB_TYPES = ['home', 'office', 'estate', 'transport', 'vehicle'] as const;
export const LANGUAGES = ['fi', 'sv', 'en', 'uk'] as const;

export type JobInput = {
  customerName: string;
  phone: string;
  email: string;
  language: (typeof LANGUAGES)[number];
  jobType: (typeof JOB_TYPES)[number];
  date: string;
  time: string;
  crew: string;
  vehicle: string;
  description: string;
  items: string;
  notes: string;
  pickupAddress: string;
  pickupAccess: string;
  pickupLat: number;
  pickupLng: number;
  deliveryAddress: string;
  deliveryAccess: string;
  deliveryLat: number;
  deliveryLng: number;
};

/** Checks the submitted form. Throws a 400 naming the first field that is wrong. */
export function parseJobInput(body: Record<string, unknown>): JobInput {
  const text = (key: string): string => {
    const value = body[key];
    if (typeof value !== 'string') throw new HttpError(400, `${key} must be text`);
    return value.trim();
  };
  const required = (key: string): string => {
    const value = text(key);
    if (!value) throw new HttpError(400, `${key} is required`);
    return value;
  };
  const matching = (key: string, pattern: RegExp): string => {
    const value = required(key);
    if (!pattern.test(value)) throw new HttpError(400, `${key} is not valid`);
    return value;
  };
  const oneOf = <T extends string>(key: string, options: readonly T[]): T => {
    const option = options.find((o) => o === body[key]);
    if (!option) throw new HttpError(400, `${key} must be one of: ${options.join(', ')}`);
    return option;
  };

  return {
    customerName: required('customerName'),
    phone: matching('phone', /^\+?[\d\s()-]{5,20}$/),
    email: text('email'),
    language: oneOf('language', LANGUAGES),
    jobType: oneOf('jobType', JOB_TYPES),
    date: matching('date', /^\d{4}-\d{2}-\d{2}$/),
    time: matching('time', /^\d{2}:\d{2}$/),
    crew: text('crew'),
    vehicle: text('vehicle'),
    description: required('description'),
    items: text('items'),
    notes: text('notes'),
    pickupAddress: required('pickupAddress'),
    pickupAccess: text('pickupAccess'),
    pickupLat: coordinate(body, 'pickupLat', 90),
    pickupLng: coordinate(body, 'pickupLng', 180),
    deliveryAddress: required('deliveryAddress'),
    deliveryAccess: text('deliveryAccess'),
    deliveryLat: coordinate(body, 'deliveryLat', 90),
    deliveryLng: coordinate(body, 'deliveryLng', 180),
  };
}

export function coordinate(body: Record<string, unknown>, key: string, limit: number): number {
  const value = body[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > limit) {
    throw new HttpError(400, `${key} is not a valid coordinate`);
  }
  return value;
}
