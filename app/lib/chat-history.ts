import type { Provider } from './chat-llm';

export interface ChatHistoryEntry {
  sessionId?: string;
  userPrompt: string;
  assistantResponse: string;
  provider: Provider;
  modelName?: string;
}

export async function recordChatHistory(entry: ChatHistoryEntry): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    return;
  }

  try {
    const pgModuleName = 'pg';
    const pg = (await import(pgModuleName)) as {
      Pool?: new (config: { connectionString: string; connectionTimeoutMillis?: number }) => {
        query: (sql: string, params: unknown[]) => Promise<unknown>;
        end: () => Promise<void>;
      };
    };

    if (!pg.Pool) {
      return;
    }

    const pool = new pg.Pool({
      connectionString: databaseUrl,
      connectionTimeoutMillis: 3000,
    });

    try {
      await pool.query(
        `INSERT INTO chat_history (session_id, user_prompt, assistant_response, provider, model_name)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          entry.sessionId ?? null,
          entry.userPrompt,
          entry.assistantResponse,
          entry.provider,
          entry.modelName ?? null,
        ],
      );
    } finally {
      await pool.end().catch(() => {});
    }
  } catch (error) {
    console.warn('[ChatHistory] Insert ignoré (base indisponible ou non configurée) :', error);
  }
}
