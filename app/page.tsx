'use client';

import { useState } from 'react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function Home() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);

    try {
      // Timeout étendu à 60s pour laisser le temps aux retries serveur
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000);

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: userMessage }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const data = await res.json();
      const reply = data.result || data.text || data.message || data.content || data.response || data.error;

      if (reply) {
        setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', content: 'Erreur: Réponse invalide' }]);
      }
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Erreur de connexion à l\'API.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex flex-col h-screen max-w-3xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4 text-center">Google Agentic Chat</h1>
      
      <div className="flex-1 overflow-y-auto border rounded-lg p-4 space-y-4 bg-gray-50 dark:bg-zinc-900">
        {messages.length === 0 && (
          <p className="text-center text-gray-500 mt-10">Pose une question pour démarrer la conversation.</p>
        )}
        {messages.map((msg, index) => (
          <div
            key={index}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className="relative max-w-[80%]">
              <div
                className={`rounded-lg p-3 whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-zinc-800 border dark:border-zinc-700'
                }`}
              >
                {msg.content}
              </div>

              {msg.role === 'assistant' && (
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(msg.content);
                      setCopiedIndex(index);
                      setTimeout(() => setCopiedIndex((v) => (v === index ? null : v)), 2000);
                    } catch (e) {
                      // ignore clipboard errors silently
                    }
                  }}
                  className="absolute top-0 right-0 mt-1 mr-1 text-xs bg-gray-100 dark:bg-zinc-700 text-gray-700 dark:text-gray-200 px-2 py-1 rounded hover:opacity-90"
                >
                  {copiedIndex === index ? 'Copié !' : 'Copier'}
                </button>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white dark:bg-zinc-800 border p-3 rounded-lg text-gray-500 animate-pulse">
              L'agent réfléchit...
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Écris ton message..."
          className="flex-1 border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-zinc-800 dark:border-zinc-700"
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2 rounded-lg disabled:opacity-50"
        >
          Envoyer
        </button>
      </form>
    </main>
  );
}
