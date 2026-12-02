"use client";
import React, { useEffect, useState } from 'react';

type Health = {
  uptimeMs: number;
  memory: { total: number; free: number; freePercent: number };
  tasks: { total: number; counts: Record<string, number> };
  timestamp: number;
};

export default function HealthPage(): React.JSX.Element {
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const fetchHealth = async () => {
      try {
        const res = await fetch('/api/health');
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const json = await res.json();
        if (mounted) {
          setHealth(json as Health);
          setError(null);
        }
      } catch (e: any) {
        if (mounted) setError(e?.message || String(e));
      }
    };

    fetchHealth();
    const id = setInterval(fetchHealth, 5000);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, []);

  return (
    <main style={{ fontFamily: 'Inter, system-ui, sans-serif', padding: 20, color: '#e6f7ff' }}>
      <h1 style={{ margin: 0, marginBottom: 8 }}>Vity — Health Dashboard</h1>
      <p style={{ marginTop: 0, color: '#666' }}>Uptime, memory and scheduler tasks snapshot</p>

      {error && <div style={{ color: 'crimson' }}>Error: {error}</div>}

      {!health && !error && <div>Loading…</div>}

      {health && (
        <section style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
            <div style={{ padding: 12, borderRadius: 8, background: '#f7f7fb' }}>
              <div style={{ fontSize: 12, color: '#666' }}>Uptime</div>
              <div style={{ fontWeight: 600 }}>{Math.round(health.uptimeMs / 1000)}s</div>
            </div>
            <div style={{ padding: 12, borderRadius: 8, background: '#f7f7fb' }}>
              <div style={{ fontSize: 12, color: '#666' }}>Free Memory</div>
              <div style={{ fontWeight: 600 }}>{health.memory.freePercent}% ({Math.round(health.memory.free / 1024 / 1024)} MB)</div>
            </div>
            <div style={{ padding: 12, borderRadius: 8, background: '#f7f7fb' }}>
              <div style={{ fontSize: 12, color: '#666' }}>Tasks</div>
              <div style={{ fontWeight: 600 }}>{health.tasks.total}</div>
            </div>
          </div>

          <div>
            <h3 style={{ marginBottom: 6 }}>Task status counts</h3>
            <div style={{ display: 'flex', gap: 12 }}>
              {Object.entries(health.tasks.counts).map(([k, v]) => (
                <div key={k} style={{ padding: 8, borderRadius: 6, background: '#fff', border: '1px solid #eee' }}>
                  <div style={{ fontSize: 12, color: '#666' }}>{k}</div>
                  <div style={{ fontWeight: 600 }}>{v}</div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 style={{ marginBottom: 6 }}>Raw snapshot</h3>
            <pre style={{ whiteSpace: 'pre-wrap', background: '#0f1720', color: '#dbeafe', padding: 12, borderRadius: 6 }}>{JSON.stringify(health, null, 2)}</pre>
          </div>
        </section>
      )}
    </main>
  );
}
