import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/app.ts';

const password = 'correct horse battery';
const input = {
  customerName: 'Test Customer', phone: '+358 40 000 0000', email: '', language: 'fi', jobType: 'home',
  date: '2027-01-15', time: '09:00', crew: 'Crew 1', vehicle: 'Van', description: 'Two-room flat',
  items: 'Sofa', notes: 'SECRET-NOTE',
  pickupAddress: 'Street 1', pickupAccess: 'DOOR-CODE', pickupLat: 63.83, pickupLng: 23.13,
  deliveryAddress: 'Street 2', deliveryAccess: '', deliveryLat: 63.09, deliveryLng: 21.61,
};

let server: Server;
let base: string;
let cookie: string;

const call = (method: string, path: string, body?: unknown, headers: Record<string, string> = { cookie }) =>
  fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'manual',
  });
const newJob = async () => (await call('POST', '/api/jobs', input)).json() as Promise<any>;

before(async () => {
  const config = { companyName: 'Movers', companyPhone: '+3581', staffPassword: password, baseUrl: 'http://localhost' };
  server = createApp(config, new DatabaseSync(':memory:')).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
  const login = await call('POST', '/api/login', { password }, {});
  assert.equal(login.status, 204);
  cookie = login.headers.get('set-cookie')!.split(';')[0]!;
});
after(() => server.close());

test('staff data needs a login', async () => {
  assert.equal((await call('GET', '/api/jobs', undefined, {})).status, 401);
  assert.equal((await call('POST', '/api/jobs', input, {})).status, 401);
  assert.equal((await call('GET', '/', undefined, {})).headers.get('location'), '/login');
  assert.equal((await call('POST', '/api/login', { password: 'wrong' }, {})).status, 401);
});

test('logging out ends the session', async () => {
  const login = await call('POST', '/api/login', { password }, {});
  const own = { cookie: login.headers.get('set-cookie')!.split(';')[0]! };
  assert.equal((await call('GET', '/api/jobs', undefined, own)).status, 200);
  await call('POST', '/api/logout', undefined, own);
  assert.equal((await call('GET', '/api/jobs', undefined, own)).status, 401);
});

test('a job without a customer or a pin is rejected', async () => {
  assert.equal((await call('POST', '/api/jobs', { ...input, customerName: ' ' })).status, 400);
  assert.equal((await call('POST', '/api/jobs', { ...input, deliveryLat: null })).status, 400);
});

test('a job can be edited and deleted', async () => {
  const job = await newJob();
  const edited: any = await (await call('PUT', `/api/jobs/${job.id}`, { ...input, time: '10:30' })).json();
  assert.equal(edited.time, '10:30');
  assert.equal(edited.token, job.token);
  await call('POST', `/api/jobs/${job.id}/steps`, { step: 'on_the_way' });
  assert.equal((await call('DELETE', `/api/jobs/${job.id}`)).status, 204);
  assert.equal((await call('GET', `/api/jobs/${job.id}`)).status, 404);
  assert.equal((await call('GET', `/api/track/${job.token}`)).status, 404);
});

test('steps go in order, once each, and can be undone', async () => {
  const { id } = await newJob();
  const url = `/api/jobs/${id}/steps`;
  assert.equal((await call('POST', url, { step: 'loading' })).status, 409);
  assert.equal((await call('POST', url, { step: 'on_the_way' })).status, 200);
  assert.equal((await call('POST', url, { step: 'on_the_way' })).status, 409);
  const undone: any = await (await call('DELETE', `${url}/on_the_way`)).json();
  assert.equal(undone.currentStep, null);
  for (const step of ['on_the_way', 'loading', 'in_transit', 'unloading', 'completed']) {
    assert.equal((await call('POST', url, { step })).status, 200);
  }
  const done: any = await (await call('GET', `/api/jobs/${id}`)).json();
  assert.equal(done.nextStep, null);
});

test('the customer sees progress but no private details', async () => {
  const { id, token } = await newJob();
  await call('POST', `/api/jobs/${id}/steps`, { step: 'on_the_way' });
  const text = await (await call('GET', `/api/track/${token}`, undefined, {})).text();
  assert.equal(JSON.parse(text).currentStep, 'on_the_way');
  for (const secret of ['SECRET-NOTE', 'DOOR-CODE', input.phone, input.customerName, input.items]) {
    assert.ok(!text.includes(secret), `leaked ${secret}`);
  }
  assert.equal((await call('GET', '/api/track/guess', undefined, {})).status, 404);
});

test('the truck is visible only while driving for this customer', async () => {
  const { id, token } = await newJob();
  const truck = () => call('PUT', `/api/jobs/${id}/truck`, { lat: 63.5, lng: 22.5 });
  const seen = async () => ((await (await call('GET', `/api/track/${token}`, undefined, {})).json()) as any).truckLat;
  assert.equal((await truck()).status, 409);
  await call('POST', `/api/jobs/${id}/steps`, { step: 'on_the_way' });
  assert.equal((await truck()).status, 200);
  assert.equal(await seen(), 63.5);
  await call('POST', `/api/jobs/${id}/steps`, { step: 'loading' });
  assert.equal(await seen(), null);
  assert.equal((await truck()).status, 409);
});
