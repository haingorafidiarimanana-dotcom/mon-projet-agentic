import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// Modèles valides dans l'API v1beta
const FALLBACK_MODELS = [
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-3.6-flash'
];

export async function generateContentWithFallback(
  prompt: string,
  preferredModel?: string,
  systemInstruction?: string,
): Promise<string> {
  let lastError: unknown = null;

  for (const modelName of preferredModel ? [preferredModel] : FALLBACK_MODELS) {
    try {
      console.log(`[LLM Fallback] Essai avec ${modelName}...`);
      const model = genAI.getGenerativeModel({
        model: modelName,
        ...(systemInstruction?.trim() ? { systemInstruction: systemInstruction.trim() } : {}),
      });
      const result = await model.generateContent(prompt);
      const text = await (result?.response?.text?.() ?? Promise.resolve(String(result)));
      if (text) return text;
    } catch (error: unknown) {
      lastError = error;
      const errMsg = error instanceof Error ? error.message : String(error);
      const errStatus = error && typeof error === 'object' && 'status' in error ? error.status : undefined;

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

  throw lastError ?? new Error('Tous les modèles de secours ont échoué.');
}
