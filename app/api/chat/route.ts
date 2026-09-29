import { NextResponse } from 'next/server';
import { generateContentWithFallback } from '../../lib/llm';

async function fetchWithRetry(fn: () => Promise<any>, retries = 3, delay = 2000) {
  try {
    return await fn();
  } catch (error: any) {
    const status =
      error?.status ||
      error?.code ||
      error?.response?.status ||
      (typeof error?.message === 'string' && error.message.includes('503') ? 503 : null);

    const isFetchFailed = typeof error?.message === 'string' && error.message.includes('fetch failed');
    const isRetryable = [429, 500, 502, 503, 504].includes(Number(status)) || isFetchFailed;

    if (retries > 0 && isRetryable) {
      console.warn(`[VITY API ${status || (isFetchFailed ? 'NETWORK_RETRY' : 'RETRY')}] Retry dans ${delay}ms... (${retries} restants)`);
      await new Promise((res) => setTimeout(res, delay));
      return fetchWithRetry(fn, retries - 1, delay * 2);
    }

    console.error('[VITY API ERROR]', error);
    throw error;
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const message = body.message || body.prompt || body.content || body.text;

    if (!message || typeof message !== 'string' || message.trim() === '') {
      return NextResponse.json(
        { error: 'Le champ message est vide ou invalide.' },
        { status: 400 }
      );
    }

    // Use fallback-capable LLM helper
    const textResult = await generateContentWithFallback(message);

    // Retourner plusieurs clés pour compatibilité front-end (évite 'Réponse invalide')
    return NextResponse.json({
      result: textResult,
      text: textResult,
      message: textResult,
      content: textResult,
      response: textResult,
    });
  } catch (error: any) {
    const payload = {
      error: error?.message || 'Erreur lors de la communication avec le modèle VITY.',
      code: error?.code || error?.status || 500,
    };
    return NextResponse.json(payload, { status: Number(payload.code) || 500 });
  }
}