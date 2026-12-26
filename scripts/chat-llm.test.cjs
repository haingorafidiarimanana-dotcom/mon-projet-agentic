/* eslint-disable @typescript-eslint/no-require-imports -- Register ts-node before loading the TypeScript modules. */
const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

require('ts-node').register({
  transpileOnly: true,
  compilerOptions: { module: 'CommonJS', moduleResolution: 'node' },
});

process.env.GEMINI_API_KEY = 'test-key';
const { generateChatResponse } = require('../app/lib/chat-llm.ts');
const { POST } = require('../app/api/chat/route.ts');
const { buildCausalSystemPrompt } = require('../src/lib/causal-prompt.ts');
const originalFetch = global.fetch;
const originalEnv = { ...process.env };

afterEach(() => {
  global.fetch = originalFetch;
  process.env = { ...originalEnv };
});

test('default provider sends the prompt and configured model to Ollama', async () => {
  delete process.env.LLM_PROVIDER;
  process.env.OLLAMA_BASE_URL = 'http://localhost:11434';
  process.env.OLLAMA_MODEL = 'local-model';
  global.fetch = async (url, options) => {
    assert.equal(url.toString(), 'http://localhost:11434/api/chat');
    const body = JSON.parse(options.body);
    assert.equal(body.model, 'local-model');
    assert.equal(body.stream, false);
    assert.equal(body.messages.length, 2);
    assert.equal(body.messages[0].role, 'system');
    assert.match(body.messages[0].content, /Principes fondamentaux de Causal Consulting/);
    assert.match(body.messages[0].content, /Observation \/ Cause racine/);
    assert.match(body.messages[0].content, /Éclairage doctrinal/);
    assert.match(body.messages[0].content, /Levier de transformation d'équipe/);
    assert.deepEqual(body.messages[1], { role: 'user', content: 'Bonjour' });
    return Response.json({ message: { content: 'Réponse locale' } });
  };
  assert.deepEqual(await generateChatResponse('Bonjour'), { text: 'Réponse locale', provider: 'ollama' });
});

test('doctrine Markdown files are loaded in order and refreshed on each request', async () => {
  const originalCwd = process.cwd();
  const temporary = await fs.mkdtemp(path.join(os.tmpdir(), 'causal-doctrine-test-'));
  const knowledge = path.join(temporary, 'knowledge');
  const directory = path.join(knowledge, 'causal-doctrine');
  const first = path.join(directory, 'a.md');
  const second = path.join(directory, 'b.md');
  const ignored = path.join(directory, 'ignored.txt');
  try {
    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(first, 'Premier document');
    await fs.writeFile(ignored, 'Ne pas charger');
    process.chdir(temporary);
    const initial = await buildCausalSystemPrompt();
    assert.match(initial, /Premier document/);
    assert.doesNotMatch(initial, /Ne pas charger/);
    await fs.writeFile(first, 'Document modifié');
    await fs.writeFile(second, 'Deuxième document');
    const updated = await buildCausalSystemPrompt();
    assert.match(updated, /Document modifié/);
    assert.match(updated, /Deuxième document/);
    assert.ok(updated.indexOf('Document modifié') < updated.indexOf('Deuxième document'));
  } finally {
    process.chdir(originalCwd);
    await fs.unlink(first);
    await fs.unlink(second);
    await fs.unlink(ignored);
    await fs.rmdir(directory);
    await fs.rmdir(knowledge);
    await fs.rmdir(temporary);
  }
});

test('missing doctrine returns an explicit error without contacting Ollama', async () => {
  const originalCwd = process.cwd();
  const temporary = await fs.mkdtemp(path.join(os.tmpdir(), 'causal-doctrine-missing-'));
  try {
    process.chdir(temporary);
    process.env.LLM_PROVIDER = 'ollama';
    global.fetch = async () => { throw new Error('unexpected network request'); };
    const response = await POST(new Request('http://localhost/api/chat', {
      method: 'POST',
      body: JSON.stringify({ prompt: 'Bonjour' }),
    }));
    assert.equal(response.status, 500);
    assert.equal((await response.json()).error.code, 'CAUSAL_DOCTRINE_ERROR');
  } finally {
    process.chdir(originalCwd);
    await fs.rmdir(temporary);
  }
});

test('Ollama has enough time to generate a longer response', async (t) => {
  process.env.LLM_PROVIDER = 'ollama';
  const signal = new AbortController().signal;
  t.mock.method(AbortSignal, 'timeout', (duration) => {
    assert.equal(duration, 600000);
    return signal;
  });
  global.fetch = async (_url, options) => {
    assert.equal(options.signal, signal);
    return Response.json({ message: { content: 'Réponse complète' } });
  };
  assert.equal((await generateChatResponse('Bonjour')).text, 'Réponse complète');
});

test('Ollama connection and timeout failures return structured errors', async () => {
  process.env.LLM_PROVIDER = 'ollama';
  for (const [failure, code, status] of [
    [new TypeError('fetch failed'), 'OLLAMA_CONNECTION_ERROR', 502],
    [new DOMException('Timed out', 'TimeoutError'), 'OLLAMA_TIMEOUT', 504],
  ]) {
    global.fetch = async () => { throw failure; };
    const response = await POST(new Request('http://localhost/api/chat', {
      method: 'POST',
      body: JSON.stringify({ prompt: 'Bonjour' }),
    }));
    assert.equal(response.status, status);
    assert.equal((await response.json()).error.code, code);
  }
});

test('a malformed Ollama response does not look like a successful reply', async () => {
  process.env.LLM_PROVIDER = 'ollama';
  global.fetch = async () => Response.json({ message: {} });
  await assert.rejects(generateChatResponse('Bonjour'), { code: 'OLLAMA_INVALID_RESPONSE' });
});

test('Gemini access denial is returned as readable structured JSON', async () => {
  process.env.LLM_PROVIDER = 'gemini';
  process.env.GEMINI_MODEL = 'test-model';
  global.fetch = async () => Response.json(
    { error: { code: 403, message: 'Permission denied', status: 'PERMISSION_DENIED' } },
    { status: 403, statusText: 'Forbidden' },
  );
  const response = await POST(new Request('http://localhost/api/chat', {
    method: 'POST',
    body: JSON.stringify({ prompt: 'Bonjour' }),
  }));
  const body = await response.json();
  assert.equal(response.status, 403);
  assert.equal(body.error.code, 'ACCESS_DENIED');
  assert.equal(body.error.provider, 'gemini');
  assert.match(body.error.message, /403/);
});

test('production prefers Gemini even when Ollama is configured', async () => {
  process.env.NODE_ENV = 'production';
  process.env.LLM_PROVIDER = 'ollama';
  process.env.OLLAMA_ENABLED = 'false';
  process.env.OLLAMA_BASE_URL = 'invalid';
  process.env.GEMINI_MODEL = 'test-model';
  global.fetch = async (url) => {
    assert.match(url.toString(), /generativelanguage\.googleapis\.com/);
    return Response.json({ candidates: [{ content: { parts: [{ text: 'Réponse Gemini' }] } }] });
  };
  assert.deepEqual(await generateChatResponse('Bonjour'), { text: 'Réponse Gemini', provider: 'gemini' });
});

test('production does not use Ollama without explicit opt-in', async () => {
  process.env.NODE_ENV = 'production';
  process.env.OLLAMA_ENABLED = 'false';
  process.env.OLLAMA_BASE_URL = 'invalid';
  process.env.GEMINI_MODEL = 'test-model';
  global.fetch = async (url) => {
    assert.match(url.toString(), /generativelanguage\.googleapis\.com/);
    return Response.json({ error: { message: 'Unavailable' } }, { status: 500 });
  };
  await assert.rejects(generateChatResponse('Bonjour'), { code: 'GEMINI_API_ERROR' });

  delete process.env.GEMINI_API_KEY;
  delete process.env.OLLAMA_ENABLED;
  global.fetch = async () => { throw new Error('unexpected network request'); };
  await assert.rejects(generateChatResponse('Bonjour'), { code: 'GEMINI_CONFIG_ERROR' });
});

test('production uses Ollama only when enabled if Gemini is unavailable', async () => {
  process.env.NODE_ENV = 'production';
  process.env.OLLAMA_ENABLED = 'true';
  process.env.GEMINI_MODEL = 'test-model';
  global.fetch = async (url) => {
    if (url.toString().includes('generativelanguage.googleapis.com')) {
      return Response.json({ error: { message: 'Unavailable' } }, { status: 500 });
    }
    assert.equal(url.toString(), 'http://localhost:11434/api/chat');
    return Response.json({ message: { content: 'Réponse locale' } });
  };
  assert.deepEqual(await generateChatResponse('Bonjour'), { text: 'Réponse locale', provider: 'ollama' });

  delete process.env.GEMINI_API_KEY;
  assert.deepEqual(await generateChatResponse('Bonjour'), { text: 'Réponse locale', provider: 'ollama' });
});

test('an invalid provider is rejected without sending the message', async () => {
  process.env.LLM_PROVIDER = 'unknown';
  global.fetch = async () => { throw new Error('unexpected network request'); };
  await assert.rejects(generateChatResponse('Bonjour'), { code: 'INVALID_LLM_PROVIDER' });
});
