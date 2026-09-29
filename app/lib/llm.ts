import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// Modèles valides dans l'API v1beta
const FALLBACK_MODELS = [
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-3.6-flash'
];

export async function generateContentWithFallback(prompt: string): Promise<string> {
  let lastError: any = null;

  for (const modelName of FALLBACK_MODELS) {
    try {
      console.log(`[LLM Fallback] Essai avec ${modelName}...`);
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const text = await (result?.response?.text?.() ?? Promise.resolve(String(result)));
      if (text) return text;
    } catch (error: any) {
      lastError = error;
      const errMsg = error?.message || String(error);
      const errStatus = error?.status;

      // On intercepte 429 (Quota), 503 (High demand) et 404 (Modèle non dispo/obsolète)
      const shouldSwitch =
        errStatus === 429 ||
        errStatus === 503 ||
        errStatus === 404 ||
        errMsg.includes('429') ||
        errMsg.includes('503') ||
        errMsg.includes('404') ||
        errMsg.toLowerCase().includes('quota') ||
        errMsg.toLowerCase().includes('limit') ||
        errMsg.toLowerCase().includes('not found');

      if (shouldSwitch) {
        console.warn(`[LLM Fallback] Échec sur ${modelName} (${errStatus || 'Error'}). Bascule sur le modèle suivant...`);
        continue;
      }

      throw error;
    }
  }

  throw new Error(`Tous les modèles de secours ont échoué. Dernière erreur : ${lastError?.message || lastError}`);
}
