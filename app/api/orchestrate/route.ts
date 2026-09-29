import { NextResponse } from 'next/server';
import { delegateTask } from '../../lib/delegator';
import { generateContentWithFallback } from '../../lib/llm';
import { schedule, getTask } from '../../lib/scheduler';

const generateId = () => `${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6)}`;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const uiLevel = Number(body.uiLevel || body.ui || 1);
    const taskData = body.taskData ?? body.data ?? {};
    const consciousnessLevel = Number(body.consciousnessLevel ?? body.level ?? 1);

    // 1. Délégation et validation centrale via delegator.ts
    const delegation = await delegateTask(uiLevel, taskData, consciousnessLevel);

    if (delegation.status === 'HOLD') {
      return NextResponse.json({ status: 'HOLD', message: delegation.message }, { status: 202 });
    }

    if (delegation.status === 'DELEGATED_TO_CLOUD') {
      return NextResponse.json({ status: 'DELEGATED_TO_CLOUD', message: delegation.message }, { status: 202 });
    }

    // Optional: run external LLM validation if requested
    if (body.validatePrompt) {
      try {
        const validationText = await generateContentWithFallback(String(body.validatePrompt));
        taskData._validation = { ok: true, text: validationText.slice(0, 1024) };
      } catch (err: any) {
        return NextResponse.json({ status: 'DELEGATED_TO_CLOUD', error: err?.message || String(err) }, { status: 502 });
      }
    }

    // 2. Planification asynchrone via scheduler.ts
    const id = generateId();
    const taskRecord = {
      id,
      uiLevel,
      taskData,
      consciousnessLevel,
      status: 'SCHEDULED' as const,
      action: delegation.action,
      target: delegation.target,
      attempts: 0,
      nextRunAt: Date.now(),
    };

    await schedule(taskRecord as any);

    return NextResponse.json({
      taskId: id,
      status: 'SCHEDULED',
      action: delegation.action,
      target: delegation.target,
      result: null,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Invalid payload' }, { status: 400 });
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id query param' }, { status: 400 });

  const task = getTask(id);
  if (!task) return NextResponse.json({ error: 'Task not found' }, { status: 404 });

  return NextResponse.json(task);
}
