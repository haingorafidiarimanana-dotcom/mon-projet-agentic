import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialization du SDK Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

// Fonction de retry gérant les erreurs temporaires (429, 500, 502, 503, 504)
async function fetchWithRetry(fn: () => Promise<any>, retries = 3, delay = 2000) {
  try {
    return await fn();
  } catch (error: any) {
    const status =
      error?.status ||
      error?.code ||
      error?.response?.status ||
      (typeof error?.message === 'string' && error.message.includes('503') ? 503 : null);

    const isRetryable = [429, 500, 502, 503, 504].includes(Number(status));

    if (retries > 0 && isRetryable) {
      console.warn(`[VITY API ${status || 'RETRY'}] Tentative dans ${delay}ms... (${retries} restantes)`);
      await new Promise((res) => setTimeout(res, delay));
      return fetchWithRetry(fn, retries - 1, delay * 2);
    }

    console.error('[VITY API ERROR]', error);
    throw error;
  }
}

export async function POST(req: Request) {
  try {
    const { message } = await req.json();

    if (!message) {
      return NextResponse.json({ error: 'Le message est requis.' }, { status: 400 });
    }

    // Exécution de l'appel Gemini sécurisé par le retry
    const response = await fetchWithRetry(async () => {
      const result = await model.generateContent(message);
      return result.response.text();
    });

    return NextResponse.json({ result: response });
  } catch (error: any) {
    const payload = {
      error: error?.message || 'Erreur lors de la communication avec le modèle VITY.',
      code: error?.code || error?.status || 500,
    };
    return NextResponse.json(payload, { status: Number(payload.code) || 500 });
  }
}