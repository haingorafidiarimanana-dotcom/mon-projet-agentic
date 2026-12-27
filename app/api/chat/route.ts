import { NextResponse } from 'next/server';
import { ChatLLMError, generateChatResponse } from '../../lib/chat-llm';
import { recordChatHistory } from '../../lib/chat-history';

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: { code: 'INVALID_REQUEST', message: 'Le corps JSON est invalide.' } }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: { code: 'INVALID_REQUEST', message: 'Le champ message est vide ou invalide.' } }, { status: 400 });
  }

  const fields = body as Record<string, unknown>;
  const message = fields.message || fields.prompt || fields.content || fields.text;
  if (typeof message !== 'string' || !message.trim()) {
    return NextResponse.json({ error: { code: 'INVALID_REQUEST', message: 'Le champ message est vide ou invalide.' } }, { status: 400 });
  }

  try {
    const { text, provider } = await generateChatResponse(message.trim());
    return NextResponse.json({ result: text, text, message: text, content: text, response: text, provider });
  } catch (error) {
    if (error instanceof ChatLLMError) {
      console.error(`[Chat ${error.provider ?? 'configuration'}] ${error.code}: ${error.message}`);
      return NextResponse.json(
        { error: { code: error.code, message: error.message, provider: error.provider } },
        { status: error.status },
      );
    }
// ...
const { text, provider } = await generateChatResponse(message.trim());
const sessionId = typeof fields.sessionId === 'string' ? fields.sessionId : undefined;
void recordChatHistory({
  sessionId,
  userPrompt: message.trim(),
  assistantResponse: text,
  provider,
  modelName:
    provider === 'gemini'
      ? process.env.GEMINI_MODEL?.trim() || 'gemini-3.6-flash'
      : process.env.OLLAMA_MODEL?.trim() || 'llama3.2:latest',
});
return NextResponse.json({ result: text, text, message: text, content: text, response: text, provider });

    console.error('[Chat] Erreur inattendue', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Erreur inattendue du serveur de chat.' } },
      { status: 500 },
    );
  }
}
