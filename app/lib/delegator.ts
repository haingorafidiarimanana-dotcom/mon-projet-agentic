import os from 'os';

export type DelegationResult = {
  status: 'OK' | 'HOLD' | 'DELEGATED_TO_CLOUD';
  action?: string;
  target?: string;
  message?: string;
};

export const validateConsciousnessLevel = (prospectLevel: number, dataComplexity: number) => {
  if (dataComplexity > prospectLevel) {
    return 'Optimisation en cours - Transition douce vers l\'Eveil requis';
  }
  return 'Alignement OK - Niveau de conscience adéquat pour traitement';
};

export const monitorSystemHealth = async (): Promise<{ pressure: 'GREEN' | 'YELLOW' | 'RED'; freeMemPercentage: number }> => {
  try {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const freeMemPercentage = (freeMem / totalMem) * 100;
    let pressure: 'GREEN' | 'YELLOW' | 'RED' = 'GREEN';
    if (freeMemPercentage < 20 && freeMemPercentage >= 10) pressure = 'YELLOW';
    else if (freeMemPercentage < 10) pressure = 'RED';
    return { pressure, freeMemPercentage };
  } catch (e) {
    return { pressure: 'GREEN', freeMemPercentage: 100 };
  }
};

export const delegateTask = async (uiLevel: number, taskData: any, consciousnessLevel: number): Promise<DelegationResult> => {
  const alignment = validateConsciousnessLevel(consciousnessLevel, taskData?.dataComplexity ?? 1);
  if (alignment.startsWith('Optimisation')) {
    return { status: 'HOLD', message: alignment };
  }

  const health = await monitorSystemHealth();
  if (health.pressure === 'YELLOW' || health.pressure === 'RED') {
    return { status: 'DELEGATED_TO_CLOUD', message: 'Optimisation mémoire en cours' };
  }

  switch (uiLevel) {
    case 1:
      return { status: 'OK', action: 'STT_LIGHT', target: 'LOCAL_CPU' };
    case 2:
      return { status: 'OK', action: 'PILLAR_MAPPING_DM', target: 'ZENBOOK_CORE' };
    case 3:
      return { status: 'OK', action: 'RELEASE_RAM_BRIDGE_CLOUD', target: 'CLOUD_SYNC' };
    case 4:
      return { status: 'OK', action: 'BACKGROUND_QUEUE', target: 'ASYNCHRONOUS' };
    default:
      return { status: 'OK', action: 'UNKNOWN', target: 'LOCAL_CPU' };
  }
};
