import express, { type ErrorRequestHandler, type Request, type RequestHandler } from 'express';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import type { Config } from './config.ts';
import { HttpError } from './errors.ts';
import { geocode } from './geocode.ts';
import { coordinate, parseJobInput } from './jobInput.ts';
import { Jobs, type Job } from './jobs.ts';
import { SESSION_DAYS, Sessions } from './sessions.ts';

const COOKIE = 'session';
const path = (relative: string) => fileURLToPath(new URL(`../${relative}`, import.meta.url));
const page = (name: string): RequestHandler => (_req, res) => res.sendFile(path(`public/${name}`));

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "img-src 'self' data: https://server.arcgisonline.com",
  "style-src 'self' 'unsafe-inline'",
  "frame-ancestors 'none'",
].join('; ');

export function createApp(config: Config, db: DatabaseSync) {
  const jobs = new Jobs(db);
  const sessions = new Sessions(db, config.staffPassword);
  const app = express();
  app.disable('x-powered-by');

  const forStaff = (job: Job) => ({ ...job, trackingUrl: `${config.baseUrl}/track/${job.token}` });

  const requireStaff: RequestHandler = (req, _res, next) => {
    if (!sessions.isValid(sessionId(req))) throw new HttpError(401, 'Please log in');
    next();
  };

  app.use((_req, res, next) => {
    res.set({ 'Content-Security-Policy': CONTENT_SECURITY_POLICY, 'X-Content-Type-Options': 'nosniff' });
    next();
  });
  app.use(express.json());

  // Pages
  app.get('/', (req, res) => {
    if (sessions.isValid(sessionId(req))) res.sendFile(path('public/staff.html'));
    else res.redirect('/login');
  });
  app.get('/login', page('login.html'));
  app.get('/track/:token', page('track.html'));
  app.use('/static', express.static(path('public')));
  app.use('/vendor/leaflet', express.static(path('node_modules/leaflet/dist')));
  app.use('/vendor/barlow', express.static(path('node_modules/@fontsource/barlow')));

  // Customer: the secret link is the only key
  app.get('/api/track/:token', (req, res) => {
    res.json(forCustomer(jobs.getByToken(req.params.token), config));
  });

  // Login
  app.post('/api/login', (req, res) => {
    if (!sessions.passwordMatches(req.body?.password)) throw new HttpError(401, 'Wrong password');
    res.cookie(COOKIE, sessions.create(), {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.baseUrl.startsWith('https:'),
      maxAge: SESSION_DAYS * 86_400_000,
    });
    res.status(204).end();
  });
  app.post('/api/logout', (req, res) => {
    sessions.remove(sessionId(req));
    res.clearCookie(COOKIE).status(204).end();
  });

  // Staff
  app.use('/api', requireStaff);
  app.get('/api/company', (_req, res) => void res.json({ name: config.companyName }));
  app.get('/api/geocode', async (req, res) => void res.json(await geocode(String(req.query.q))));
  app.get('/api/jobs', (_req, res) => void res.json(jobs.list().map(forStaff)));
  app.post('/api/jobs', (req, res) => void res.status(201).json(forStaff(jobs.create(parseJobInput(body(req))))));
  app.get('/api/jobs/:id', (req, res) => void res.json(forStaff(jobs.get(Number(req.params.id)))));
  app.put('/api/jobs/:id', (req, res) => {
    res.json(forStaff(jobs.update(Number(req.params.id), parseJobInput(body(req)))));
  });
  app.delete('/api/jobs/:id', (req, res) => {
    jobs.remove(Number(req.params.id));
    res.status(204).end();
  });
  app.post('/api/jobs/:id/steps', (req, res) => {
    res.json(forStaff(jobs.complete(Number(req.params.id), body(req).step)));
  });
  app.delete('/api/jobs/:id/steps/:step', (req, res) => {
    res.json(forStaff(jobs.undo(Number(req.params.id), req.params.step)));
  });
  app.put('/api/jobs/:id/truck', (req, res) => {
    const lat = coordinate(body(req), 'lat', 90);
    const lng = coordinate(body(req), 'lng', 180);
    res.json(forStaff(jobs.setTruck(Number(req.params.id), lat, lng)));
  });

  app.use(() => {
    throw new HttpError(404, 'Not found');
  });
  app.use(handleError);
  return app;
}

/** Only what the customer needs. Contact details, door codes, items and notes stay with the staff. */
function forCustomer(job: Job, config: Config) {
  const { language, date, time, crew, vehicle, pickupAddress, pickupLat, pickupLng } = job;
  const { deliveryAddress, deliveryLat, deliveryLng, steps, currentStep, driving, truckLat, truckLng, truckAt } = job;
  return {
    companyName: config.companyName,
    companyPhone: config.companyPhone,
    language, date, time, crew, vehicle,
    pickupAddress, pickupLat, pickupLng,
    deliveryAddress, deliveryLat, deliveryLng,
    steps, currentStep, driving,
    truckLat, truckLng, truckAt,
  };
}

function body(req: Request): Record<string, unknown> {
  if (typeof req.body !== 'object' || req.body === null) throw new HttpError(400, 'Expected a JSON body');
  return req.body;
}

function sessionId(req: Request): string {
  return req.headers.cookie?.match(/(?:^|; )session=([^;]+)/)?.[1] ?? '';
}

const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  const status = error.status ?? 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ error: status === 500 ? 'Something went wrong on the server' : error.message });
};
