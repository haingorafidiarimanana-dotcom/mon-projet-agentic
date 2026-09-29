import { NextResponse } from 'next/server';
import os from 'os';
import { getAllTasks } from '../../lib/scheduler';

export async function GET() {
  try {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const freeMemPercentage = Math.round((freeMem / totalMem) * 100 * 100) / 100;

    const tasks = getAllTasks();
    const counts = tasks.reduce(
      (acc, t) => {
        acc[t.status] = (acc[t.status] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    return NextResponse.json({
      uptimeMs: process.uptime() * 1000,
      memory: { total: totalMem, free: freeMem, freePercent: freeMemPercentage },
      tasks: { total: tasks.length, counts },
      timestamp: Date.now(),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || String(err) }, { status: 500 });
  }
}
