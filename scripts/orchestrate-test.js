const fetch = (...args) => import('node-fetch').then(({default: f}) => f(...args));

const API = process.env.API_URL || 'http://localhost:3000/api/orchestrate';

async function createTask(uiLevel = 2) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uiLevel, taskData: { foo: 'bar' }, consciousnessLevel: 2, dataComplexity: 1 }),
  });
  const json = await res.json();
  console.log('createTask ->', json);
  return json.taskId;
}

async function getTask(id) {
  const res = await fetch(`${API}?id=${id}`);
  const json = await res.json();
  console.log('getTask ->', json);
  return json;
}

(async () => {
  const id = await createTask(2);
  if (!id) return;
  // Poll status every 1s up to 10s
  for (let i = 0; i < 15; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const t = await getTask(id);
    if (t.status === 'COMPLETED' || t.status === 'FAILED') break;
  }
})();
