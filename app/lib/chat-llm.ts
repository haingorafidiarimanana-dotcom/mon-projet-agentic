import { GoogleGenerativeAIFetchError } from '@google/generative-ai';
import { generateContentWithFallback } from './llm';
import { buildCausalSystemPrompt } from '../../src/lib/causal-prompt';

type Provider = 'ollama' | 'gemini';

export class ChatLLMError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly status: number,
    public readonly provider?: Provider,
  ) {
    super(message);
  }
}

export async function generateChatResponse(prompt: string): Promise<{ text: string; provider: Provider }> {
  const production = process.env.NODE_ENV === 'production';
  const ollamaEnabled = process.env.OLLAMA_ENABLED === 'true';
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY?.trim());
  const provider = production
    ? (hasGeminiKey || !ollamaEnabled ? 'gemini' : 'ollama')
    : (process.env.LLM_PROVIDER?.trim() || 'ollama');

  try {
    return await generateWithProvider(prompt, provider);
  } catch (error) {
    if (production && provider === 'gemini' && hasGeminiKey && ollamaEnabled) {
      console.error('[Chat gemini] Échec du fournisseur ; bascule vers Ollama.', error);
      return generateWithProvider(prompt, 'ollama');
    }
    throw error;
  }
}

async function generateWithProvider(prompt: string, provider: string): Promise<{ text: string; provider: Provider }> {
  if (provider === 'ollama') {
    const baseUrl = process.env.OLLAMA_BASE_URL?.trim() || 'http://localhost:11434';
    const model = process.env.OLLAMA_MODEL?.trim() || 'qwen2.5:7b';
    let url: URL;
    try {
      url = new URL(baseUrl);
    } catch {
      throw new ChatLLMError('OLLAMA_BASE_URL est invalide.', 'OLLAMA_CONFIG_ERROR', 500, provider);
    }
    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new ChatLLMError('OLLAMA_BASE_URL doit utiliser HTTP ou HTTPS.', 'OLLAMA_CONFIG_ERROR', 500, provider);
    }
    url.pathname = `${url.pathname.replace(/\/+$/, '')}/api/chat`;
    url.search = '';
    url.hash = '';
    let response: Response;

    let systemPrompt: string;
    try {
      systemPrompt = await buildCausalSystemPrompt();
    } catch (error) {
      console.error('[Chat ollama] Échec du chargement de la doctrine causale', error);
      throw new ChatLLMError('Impossible de charger la doctrine causale.', 'CAUSAL_DOCTRINE_ERROR', 500, provider);
    }

    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: prompt }],
          stream: false,
        }),
        signal: AbortSignal.timeout(600000),
      });
    } catch (error) {
      if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
        throw new ChatLLMError('Ollama ne répond pas dans le délai imparti.', 'OLLAMA_TIMEOUT', 504, provider);
      }
      throw new ChatLLMError('Connexion à Ollama impossible. Vérifiez son adresse et son démarrage.', 'OLLAMA_CONNECTION_ERROR', 502, provider);
    }

    if (!response.ok) {
      throw new ChatLLMError(
        `Ollama a refusé la requête (HTTP ${response.status}). Vérifiez notamment que le modèle est installé.`,
        'OLLAMA_API_ERROR', 502, provider,
      );
    }

    let data: unknown;
    try {
      data = await response.json();
    } catch (error) {
      if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
        throw new ChatLLMError('Ollama ne répond pas dans le délai imparti.', 'OLLAMA_TIMEOUT', 504, provider);
      }
      throw new ChatLLMError('Ollama a renvoyé une réponse JSON invalide.', 'OLLAMA_INVALID_RESPONSE', 502, provider);
    }
    if (
      typeof data !== 'object' || data === null || !('message' in data) ||
      typeof data.message !== 'object' || data.message === null || !('content' in data.message) ||
      typeof data.message.content !== 'string' || !data.message.content.trim()
    ) {
      throw new ChatLLMError('Ollama a renvoyé une réponse vide ou invalide.', 'OLLAMA_INVALID_RESPONSE', 502, provider);
    }
    return { text: data.message.content, provider };
  }

  if (provider === 'gemini') {
    if (!process.env.GEMINI_API_KEY?.trim()) {
      throw new ChatLLMError('GEMINI_API_KEY est absente.', 'GEMINI_CONFIG_ERROR', 500, provider);
    }
    try {
      const text = await generateContentWithFallback(prompt, process.env.GEMINI_MODEL?.trim() || undefined);
      return { text, provider };
    } catch (error) {
      if (error instanceof GoogleGenerativeAIFetchError) {
        if (error.status === 403) {
          throw new ChatLLMError('Accès à Gemini refusé (403 / ACCESS_DENIED). Vérifiez la clé API et les autorisations du projet.', 'ACCESS_DENIED', 403, provider);
        }
        throw new ChatLLMError(`Gemini a refusé la requête (HTTP ${error.status}). Vérifiez la configuration et les quotas.`, 'GEMINI_API_ERROR', 502, provider);
      }
      throw new ChatLLMError('La communication avec Gemini a échoué. Vérifiez la configuration et la connexion.', 'GEMINI_ERROR', 502, provider);
    }
  }

  throw new ChatLLMError('LLM_PROVIDER doit valoir ollama ou gemini.', 'INVALID_LLM_PROVIDER', 500);
}
