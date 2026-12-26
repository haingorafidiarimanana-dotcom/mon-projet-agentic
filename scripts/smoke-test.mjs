const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:8080';

async function request(path, options = {}, timeout = 15000) {
  const response = await fetch(new URL(path, baseUrl), {
    ...options,
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`${options.method || 'GET'} ${path}: HTTP ${response.status} ${body.slice(0, 1000)}`);
  }
  return response;
}

try {
  const health = await (await request('/api/health')).json();
  if (typeof health.uptimeMs !== 'number' || typeof health.tasks?.total !== 'number') {
    throw new Error('GET /api/health : réponse invalide');
  }
  console.log('GET /api/health : OK');

  const home = await request('/');
  if (!(await home.text()).includes('<html')) {
    throw new Error('GET / : réponse HTML invalide');
  }
  console.log('GET / : OK');

  const chat = await (await request('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'Bonjour, réponds brièvement.' }),
  }, 660000)).json();
  if (typeof chat.text !== 'string' || !chat.text.trim() || !['gemini', 'ollama'].includes(chat.provider)) {
    throw new Error('POST /api/chat : réponse invalide');
  }
  console.log(`POST /api/chat : OK (${chat.provider})`);
} catch (error) {
  console.error('Échec du smoke test :', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
