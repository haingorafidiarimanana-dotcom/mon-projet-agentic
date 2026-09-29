import { fetchWithRetry } from './fetchWithRetry';
import { delegateTask, DelegationResult } from './delegator';

type TaskRecord = {
  id: string;
  uiLevel: number;
  taskData: any;
  consciousnessLevel: number;
  status: 'SCHEDULED' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'HOLD';
  attempts: number;
  nextRunAt: number;
  result?: any;
};

const store = new Map<string, TaskRecord>();

export const schedule = async (task: TaskRecord) => {
  store.set(task.id, task);
  // schedule immediate run
  void runTask(task.id);
};

const runTask = async (id: string) => {
  const t = store.get(id);
  if (!t) return;
  if (t.status === 'RUNNING') return;
  t.status = 'RUNNING';
  store.set(id, t);

  try {
    // Delegation/routing check
    const delegation: DelegationResult = await delegateTask(t.uiLevel, t.taskData, t.consciousnessLevel as number);
    if (delegation.status === 'HOLD') {
      t.status = 'HOLD';
      t.result = { message: delegation.message };
      store.set(id, t);
      return;
    }
    if (delegation.status === 'DELEGATED_TO_CLOUD') {
      // Simulate delegating to cloud by marking completed with message
      t.status = 'COMPLETED';
      t.result = { message: 'Delegated to cloud', detail: delegation.message };
      store.set(id, t);
      return;
    }

    // Simulate executing action; external network calls should use fetchWithRetry
    if (t.taskData?.callUrl) {
      const resText = await fetchWithRetry<string>(() => fetch(t.taskData.callUrl as string).then((r) => {
        if (!r.ok) throw Object.assign(new Error('Fetch failed'), { status: r.status });
        return r.text();
      }), 3, 2000);
      t.result = { output: resText.slice(0, 2048) };
    } else if (t.taskData?.incidentId && t.taskData?.requireDetailedResolution) {
      // Simulate a detailed ITIL resolution for the given incident
      await new Promise((r) => setTimeout(r, 800 + Math.random() * 1200));
      const incidentId = String(t.taskData.incidentId);
      const rootCause = `Transient network congestion impacting upstream service for ${incidentId}`;
      const osiAnalysis = {
        layer1: 'Physical: no hardware faults detected',
        layer2: 'Data Link: stable',
        layer3: 'Network: intermittent packet loss observed',
        layer4: 'Transport: TCP retransmits increased during incident',
        layer5: 'Session: reconnects observed',
        layer6: 'Presentation: not applicable',
        layer7: 'Application: downstream API latency spikes',
      };
      const commands = [
        `sudo ethtool -S eth0 | grep "rx_errors" # check NIC errors`,
        `tc qdisc show dev eth0 # inspect traffic shaping`,
        `curl -svS http://downstream.service/health # downstream health check`,
        `sudo systemctl restart network-manager # ephemeral recovery attempt`,
      ];
      const confirmationTest = `Re-run simulated workload and verify p95 latency < 300ms for 5 minutes.`;

      t.result = {
        incidentId,
        rootCause,
        osiAnalysis,
        commands,
        confirmationTest,
        executedAction: delegation.action,
        executedTarget: delegation.target,
      };
    } else {
      // local simulated execution delay
      await new Promise((r) => setTimeout(r, 500 + Math.random() * 1000));
      t.result = { message: `Executed ${delegation.action} on ${delegation.target}` };
    }

    t.status = 'COMPLETED';
    store.set(id, t);
  } catch (err: any) {
    t.attempts = (t.attempts || 0) + 1;
    if (t.attempts < 4) {
      t.status = 'SCHEDULED';
      t.nextRunAt = Date.now() + 1000 * Math.pow(2, t.attempts);
      store.set(id, t);
      setTimeout(() => void runTask(id), t.nextRunAt - Date.now());
    } else {
      t.status = 'FAILED';
      t.result = { error: err?.message || String(err) };
      store.set(id, t);
    }
  }
};

export const getTask = (id: string) => store.get(id);

export const getAllTasks = () => Array.from(store.values());
