'use client';

import { useState } from 'react';
import Image from 'next/image';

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
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col p-4">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white">
        <div className="p-4">
          <Image
            src="/causal-consulting-logo-principal-banniere.png"
            alt="Causal Consulting"
            width={682}
            height={176}
            priority
            className="h-auto w-56 max-w-full"
          />
        </div>
        <h1 className="px-4 pb-4 text-xl font-semibold text-[#1E0A45] sm:pb-0">VoiceInsight</h1>
      </header>

      <div className="min-h-72 flex-1 overflow-y-auto rounded-lg border border-slate-200 bg-white p-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center text-center">
            <div className="bg-white p-4">
              <Image
                src="/causal-consulting-logo-principal-carre.png"
                alt="Logo Causal Consulting"
                width={1024}
                height={1024}
                priority
                className="h-auto w-44 max-w-full"
              />
            </div>
            <p className="text-slate-600">Pose une question pour démarrer la conversation.</p>
          </div>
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
                    ? 'bg-[#1E0A45] text-white'
                    : 'border border-slate-200 bg-[#F8FAFC]'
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
                  className="absolute top-0 right-0 mt-1 mr-1 rounded bg-slate-200 px-2 py-1 text-xs text-[#0B2545] hover:opacity-90"
                >
                  {copiedIndex === index ? 'Copié !' : 'Copier'}
                </button>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="animate-pulse rounded-lg border border-slate-200 bg-[#F8FAFC] p-3 text-slate-600">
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
          aria-label="Message"
          placeholder="Écris ton message..."
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#63B8FF]"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-[#1E0A45] px-5 py-2 font-medium text-white hover:bg-[#0B2545] disabled:opacity-50"
        >
          Envoyer
        </button>
      </form>
    </main>
  );
}
