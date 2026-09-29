import fetch from 'node-fetch';
import { setTimeout as wait } from 'timers/promises';

const BASE = process.env.BASE_URL || 'http://localhost:3000';

async function postTask(payload: any) {
  const res = await fetch(`${BASE}/api/orchestrate`, {
    method: 'POST',
    body: JSON.stringify(payload),
    headers: { 'Content-Type': 'application/json' },
  });
  return res.json();
}

async function getTask(id: string) {
  const res = await fetch(`${BASE}/api/orchestrate?id=${encodeURIComponent(id)}`);
  return res.json();
}

async function run() {
  console.log('Starting dry-run integration test...');
  const tasks = [] as string[];

  for (let i = 0; i < 8; i++) {
    const ui = (i % 4) + 1;
    const payload = { uiLevel: ui, taskData: { note: `dry-run-${i}`, callUrl: i % 2 === 0 ? `${BASE}/api/health` : undefined } };
    const res = await postTask(payload);
    console.log('Posted', res.taskId, 'action', res.action);
    tasks.push(res.taskId);
    await wait(150);
  }

  console.log('Polling tasks for completion...');
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    let completed = 0;
    for (const id of tasks) {
      const t = await getTask(id);
      if (t?.status === 'COMPLETED' || t?.status === 'FAILED' || t?.status === 'HOLD') completed++;
    }
    console.log(`Completed ${completed}/${tasks.length}`);
    if (completed === tasks.length) break;
    await wait(1000);
  }

  console.log('Dry-run finished. Fetching final states:');
  for (const id of tasks) {
    const t = await getTask(id);
    console.log(id, t.status, t.result ? JSON.stringify(t.result).slice(0, 120) : '');
  }
}

run().catch((e) => {
  console.error('Dry-run failed:', e);
  process.exit(1);
});
