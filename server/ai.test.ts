// Uses a fake provider: no network, no database, no AI credit.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { streamAnswer, type AnswerRequest } from './ai.ts';

const realFetch = globalThis.fetch;
delete process.env.GEMINI_API_KEY;
afterEach(() => {
  globalThis.fetch = realFetch;
});

function fakeGateway(...replies: Array<() => Response>) {
  const calls: RequestInit[] = [];
  globalThis.fetch = (async (_url: unknown, init: RequestInit) => {
    calls.push(init);
    return replies[Math.min(calls.length, replies.length) - 1]();
  }) as typeof fetch;
  return calls;
}
const status = (code: number) => () => new Response('upstream problem', { status: code });
const stream = (body: string) => () => new Response(body);
const words = (...parts: string[]) =>
  parts.map((content) => `data: ${JSON.stringify({ model: 'fake-model', choices: [{ delta: { content } }] })}\n\n`).join('');

async function ask(over: Partial<AnswerRequest> = {}, baseUrl = 'https://1.1.1.1/v1') {
  let shown = '';
  const answer = await streamAnswer({
    gateway: { baseUrl, apiKey: 'fake-key', maxTokens: 50, systemPrompt: 'test' },
    model: 'auto', fallbackModel: 'auto:fast', modelLabel: 'Router', mode: 'auto', history: [], message: 'হ্যালো',
    signal: new AbortController().signal, onModel: () => {}, onText: (t) => { shown += t; }, ...over,
  });
  return { ...answer, shown };
}

test('streams the answer, skips broken lines and caps the output', async () => {
  const calls = fakeGateway(stream(`${words('হ্যাঁ, ')}data: {broken\n\n${words('পারব').trimEnd()}`));
  assert.deepEqual(await ask(), { text: 'হ্যাঁ, পারব', shown: 'হ্যাঁ, পারব', model: 'fake-model' });
  assert.equal(calls.length, 1);
  assert.equal(JSON.parse(String(calls[0].body)).max_tokens, 50);
  assert.equal(calls[0].redirect, 'error');
});

const models = (calls: RequestInit[]) => calls.map((c) => JSON.parse(String(c.body)).model);

test('after a temporary error the fallback model answers, and the next question starts with it', async () => {
  const calls = fakeGateway(status(502), stream(words('ঠিক আছে')));
  assert.equal((await ask({ model: 'broken' })).text, 'ঠিক আছে');
  assert.equal((await ask({ model: 'broken' })).text, 'ঠিক আছে');
  assert.equal((await ask({ model: 'other' })).text, 'ঠিক আছে');
  assert.deepEqual(models(calls), ['broken', 'auto:fast', 'auto:fast', 'other']);
});

test('the failed model is tried again after five minutes', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const calls = fakeGateway(status(502), stream(words('হ্যাঁ')));
  await ask({ model: 'recovers' });
  t.mock.timers.tick(5 * 60_000 + 1);
  await ask({ model: 'recovers' });
  assert.deepEqual(models(calls), ['recovers', 'auto:fast', 'recovers']);
});

test('never more than two attempts, and no retry when the key is refused', async () => {
  const down = fakeGateway(status(502));
  assert.equal((await ask()).text, '');
  assert.equal(down.length, 2);
  const refused = fakeGateway(status(401));
  assert.equal((await ask()).text, '');
  assert.equal(refused.length, 1);
});

test('no second attempt after text was shown or the visitor left', async () => {
  const cut = fakeGateway(() => new Response(new ReadableStream({
    start(c) { c.enqueue(new TextEncoder().encode(words('অর্ধেক'))); },
    pull(c) { c.error(new Error('connection lost')); },
  })));
  assert.equal((await ask()).text, 'অর্ধেক');
  assert.equal(cut.length, 1);
  const left = fakeGateway(status(502));
  await ask({ signal: AbortSignal.abort() });
  assert.equal(left.length, 1);
});

test('the key is never sent to a private address', async () => {
  const calls = fakeGateway(stream(words('x')));
  assert.equal((await ask({}, 'https://127.0.0.1/v1')).text, '');
  assert.equal(calls.length, 0);
});
