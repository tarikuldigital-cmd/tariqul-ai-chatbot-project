// Needs an empty MySQL or MariaDB test database in DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Request } from 'express';
import type { ChatMessage } from '../src/types.ts';
import { resolveGuest } from './auth.ts';
import { ready } from './db.ts';
import * as store from './store.ts';

const request = (ip: string, device: string) =>
  ({ ip, headers: { 'x-guest-id': device, 'user-agent': 'test' } }) as unknown as Request;
const person = (uid: string, email = `${uid}@example.com`) =>
  store.upsertVerifiedUser({ uid, email, emailVerified: true, name: uid, photoURL: '' });
const message = (text: string): ChatMessage => ({ id: text, role: 'user', text, createdAt: '' });

before(async () => {
  if (!process.env.DB_NAME?.includes('test')) throw new Error('DB_NAME must contain "test": this deletes data');
  const db = await ready();
  for (const t of ['users', 'guest_usage', 'monthly_usage', 'chats', 'usage_logs']) await db.query(`DELETE FROM ${t}`);
  await store.updateAdminSettings({ guestDailyLimit: 3, userDailyLimit: 5, monthlyBudgetMessages: 1000 });
});
after(async () => (await ready()).end());

test('parallel guest requests cannot pass the daily limit', async () => {
  const guest = resolveGuest(request('10.0.0.1', 'device-one'));
  const results = await Promise.all(Array.from({ length: 12 }, () => store.reserveQuota(guest)));
  assert.equal(results.filter((r) => r.allowed).length, 3);
});

test('changing the device id does not give unlimited messages', async () => {
  let allowed = 0;
  for (let i = 0; i < 40; i++) {
    if ((await store.reserveQuota(resolveGuest(request('10.0.0.2', `rotating-${i}`)))).allowed) allowed++;
  }
  assert.equal(allowed, 30);
});

test('parallel user requests cannot pass the daily limit, and a refund gives one back', async () => {
  const user = await person('limit-user');
  const results = await Promise.all(Array.from({ length: 15 }, () => store.reserveQuota({ user })));
  assert.equal(results.filter((r) => r.allowed).length, 5);
  assert.equal((await store.refundQuota({ user })).remaining, 1);
});

test('the monthly budget stops parallel requests, admins included', async () => {
  const [[row]] = (await (await ready()).query('SELECT used FROM monthly_usage')) as any;
  await store.updateAdminSettings({ monthlyBudgetMessages: row.used + 4, userDailyLimit: 1000 });
  const user = await person('budget-user');
  const results = await Promise.all(Array.from({ length: 12 }, () => store.reserveQuota({ user })));
  assert.equal(results.filter((r) => r.allowed).length, 4);
  assert.ok(results.some((r) => r.code === 'budget_exceeded'));
  await store.updateAdminSettings({ monthlyBudgetMessages: 1000 });
});

test('a user cannot read, rename, delete, rate or extend another user\'s chat', async () => {
  const chat = await store.appendMessagesToChat('owner', undefined, message('secret'), message('answer'));
  assert.equal(await store.getUserChat('intruder', chat.id), null);
  assert.equal(await store.renameUserChat('intruder', chat.id, 'mine'), null);
  assert.equal(await store.deleteUserChat('intruder', chat.id), false);
  assert.equal(await store.setMessageFeedback('intruder', chat.id, 'answer', 'up'), false);
  assert.deepEqual(await store.listUserChats('intruder'), []);
  const other = await store.appendMessagesToChat('intruder', chat.id, message('q'), message('a'));
  assert.notEqual(other.id, chat.id);
  assert.equal((await store.getUserChat('owner', chat.id))?.messages.length, 2);
});

test('only OWNER_EMAIL becomes admin, and nobody does when it is empty', async () => {
  delete process.env.OWNER_EMAIL;
  assert.equal((await person('early')).role, 'user');
  process.env.OWNER_EMAIL = 'Boss@Example.com';
  assert.equal((await person('boss', 'boss@example.com')).role, 'admin');
  assert.equal((await person('early')).role, 'user');
});

test('an API key saved in the admin panel is encrypted and never returned', async () => {
  delete process.env.KEY_ENCRYPTION_SECRET;
  assert.ok((await store.updateAdminSettings({ newApiKey: 'test-key-123456' })).error);
  process.env.KEY_ENCRYPTION_SECRET = 'a-test-secret-of-enough-length';
  const saved = await store.updateAdminSettings({ newApiKey: 'test-key-123456' });
  assert.ok(!JSON.stringify(saved).includes('test-key-123456'));
  const [[row]] = (await (await ready()).query("SELECT data FROM settings WHERE id = 'main'")) as any;
  assert.ok(!row.data.includes('test-key-123456'));
  assert.equal((await store.getResolvedGatewayConfig()).apiKey, 'test-key-123456');
  await store.updateAdminSettings({ newApiKey: '__CLEAR__' });
  assert.equal((await store.getAdminOverviewStats()).dailyBreakdown.length, 7);
});

test('the gateway address must be https and public', async () => {
  for (const bad of [
    'http://example.com', 'https://localhost', 'https://127.1.1.1', 'https://2130706433', 'https://10.0.0.1', 'https://169.254.169.254',
    'https://100.64.0.1', 'https://[::1]', 'https://[fd00::1]', 'https://[::ffff:10.0.0.1]', 'https://user:pass@example.com', 'https://db.internal',
  ]) assert.equal(store.isSafeExternalUrl(bad), false, bad);
  assert.equal(store.isSafeExternalUrl('https://ai.bunonfabrics.com/v1'), true);
  assert.equal(store.isSafeExternalUrl('https://[2606:4700::1111]/v1'), true);
  assert.equal(await store.resolvesToPublicAddress('https://127.0.0.1'), false);
  assert.equal(await store.resolvesToPublicAddress('https://1.1.1.1/v1'), true);
  assert.equal(await store.resolvesToPublicAddress('https://[2606:4700::1111]/v1'), true);
});
