import { setTimeout as wait } from 'timers/promises';

const BASE = process.env.BASE_URL || 'http://localhost:3000';

interface TaskResponse {
  taskId?: string;
  action?: string;
  status?: string;
  result?: unknown;
}

async function postTask(payload: unknown): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/orchestrate`, {
    method: 'POST',
    body: JSON.stringify(payload),
    headers: { 'Content-Type': 'application/json' },
  });
  
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }
  
  return res.json() as Promise<TaskResponse>;
}

async function getTask(id: string): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/orchestrate?id=${encodeURIComponent(id)}`);
  
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }
  
  return res.json() as Promise<TaskResponse>;
}

async function run(): Promise<void> {
  console.log('Starting dry-run integration test...');
  const tasks: string[] = [];

  for (let i = 0; i < 8; i++) {
    const ui = (i % 4) + 1;
    const payload = { uiLevel: ui, taskData: { note: `dry-run-${i}`, callUrl: i % 2 === 0 ? `${BASE}/api/health` : undefined } };
    const res = await postTask(payload);
    console.log('Posted', res.taskId, 'action', res.action);
    if (res.taskId) tasks.push(res.taskId);
    await wait(150);
  }

  console.log('Polling tasks for completion...');
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    let completed = 0;
    for (const id of tasks) {
      const t: TaskResponse = await getTask(id);
      if (t?.status === 'COMPLETED' || t?.status === 'FAILED' || t?.status === 'HOLD') completed++;
    }
    console.log(`Completed ${completed}/${tasks.length}`);
    if (completed === tasks.length) break;
    await wait(1000);
  }

  console.log('Dry-run finished. Fetching final states:');
  for (const id of tasks) {
    const t: TaskResponse = await getTask(id);
    console.log(id, t.status, t.result ? JSON.stringify(t.result).slice(0, 120) : '');
  }
}

run().catch((e) => {
  console.error('Dry-run failed:', e);
  process.exit(1);
});
