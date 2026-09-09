import assert from 'node:assert/strict';
import { test } from 'node:test';
import { POST } from '../src/app/api/roadmaps/generate/route';
import { POST as validate } from '../src/app/api/roadmaps/validate/route';
import { GenerateRequestSchema, generationCacheKey } from '../src/lib/ai/request';
import { readJsonBody } from '../src/lib/http/jsonBody';

const message = { messages: [{ role: 'user', content: 'Teach me basic Python.' }] };
const request = (body: unknown, headers = {}) => new Request('http://127.0.0.1:3000/api/roadmaps/generate', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });

test('cache keys include text past the old 800-character cutoff', () => {
  const a = GenerateRequestSchema.parse({ messages: [{ role: 'user', content: 'a'.repeat(800) + ' Python' }] });
  const b = GenerateRequestSchema.parse({ messages: [{ role: 'user', content: 'a'.repeat(800) + ' Rust' }] });
  assert.notEqual(generationCacheKey(a), generationCacheKey(b));
});
test('caps per-message and combined request size', () => {
  assert.equal(GenerateRequestSchema.safeParse({ messages: [{ role: 'user', content: 'a'.repeat(8001) }] }).success, false);
  assert.equal(GenerateRequestSchema.safeParse({ messages: Array.from({ length: 7 }, () => ({ role: 'user', content: 'a'.repeat(8000) })) }).success, false);
});
test('streamed bodies cannot evade byte limits with a missing or false Content-Length', async () => {
  await assert.rejects(readJsonBody(request({ text: 'x'.repeat(100) }, { 'content-length': '1' }), 20), /too large/);
});
test('malformed JSON and wrong media types are rejected by validation API', async () => {
  const bad = new Request('http://localhost/api/roadmaps/validate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' });
  assert.equal((await validate(bad)).status, 400);
  assert.equal((await validate(new Request('http://localhost/api/roadmaps/validate', { method: 'POST', body: '{}' }))).status, 415);
});
test('paid generation requires explicit opt-in and validates before making any request', async () => {
  const before = { enabled: process.env.CG_ALLOW_AI_GENERATION, openai: process.env.OPENAI_API_KEY, gemini: process.env.GEMINI_API_KEY };
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw new Error('PROVIDER_PRIVATE_DIAGNOSTIC'); };
  try {
    delete process.env.CG_ALLOW_AI_GENERATION;
    process.env.OPENAI_API_KEY = 'test-placeholder'; process.env.GEMINI_API_KEY = 'test-placeholder';
    assert.equal((await POST(request(message))).status, 503);
    assert.equal(calls, 0);
    process.env.CG_ALLOW_AI_GENERATION = 'true';
    assert.equal((await POST(request(message, { origin: 'https://unrelated.example' }))).status, 403);
    assert.equal((await POST(request({ messages: [] }))).status, 400);
    delete process.env.GEMINI_API_KEY;
    assert.equal((await POST(request(message))).status, 503);
    assert.equal(calls, 0);
    process.env.GEMINI_API_KEY = 'test-placeholder';
    const failure = await POST(request(message));
    assert.equal(failure.status, 502);
    assert.equal(calls, 1);
    assert.equal((await failure.text()).includes('PROVIDER_PRIVATE_DIAGNOSTIC'), false);
  } finally {
    globalThis.fetch = originalFetch;
    for (const [name, value] of Object.entries({ CG_ALLOW_AI_GENERATION: before.enabled, OPENAI_API_KEY: before.openai, GEMINI_API_KEY: before.gemini })) {
      if (value === undefined) delete process.env[name]; else process.env[name] = value;
    }
  }
});
