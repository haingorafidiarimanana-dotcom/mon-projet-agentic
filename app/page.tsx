'use client';

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[#0B2545]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function renderMessageContent(content: string) {
  const lines = content.split('\n');
  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {lines.map((rawLine, i) => {
        const line = rawLine.trim();
        if (!line) return <div key={i} className="h-1" />;
        if (/^-{3,}$/.test(line)) {
          return <hr key={i} className="my-2 border-slate-200" />;
        }
        if (line.startsWith('### ')) {
          return (
            <h4 key={i} className="pt-1 text-sm font-semibold text-[#1E0A45]">
              {renderInlineBold(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3 key={i} className="pt-1 text-base font-semibold text-[#1E0A45]">
              {renderInlineBold(line.slice(3))}
            </h3>
          );
        }
        if (line.startsWith('# ')) {
          return (
            <h3 key={i} className="pt-1 text-base font-bold text-[#1E0A45]">
              {renderInlineBold(line.slice(2))}
            </h3>
          );
        }
        if (/^[-*]\s+/.test(line)) {
          return (
            <div key={i} className="flex gap-2 pl-2">
              <span className="text-[#1E0A45]">•</span>
              <span className="flex-1">{renderInlineBold(line.replace(/^[-*]\s+/, ''))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineBold(rawLine)}</p>;
      })}
    </div>
  );
}
import { useState } from 'react';
import Image from 'next/image';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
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

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 610000);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: userMessage }),
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok) {
        const detail = typeof data.error === 'object' && data.error !== null ? data.error : null;
        const message = typeof detail?.message === 'string' ? detail.message : 'Erreur lors de la communication avec le modèle.';
        const code = typeof detail?.code === 'string' ? ` (${detail.code})` : '';
        setMessages((prev) => [...prev, { role: 'assistant', content: `${message}${code}`, isError: true }]);
        return;
      }

      const reply = data.result || data.text || data.message || data.content || data.response;

      if (typeof reply === 'string' && reply.trim()) {
        setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', content: 'Erreur : réponse invalide.', isError: true }]);
      }
    } catch (err) {
      const message = err instanceof Error && err.name === 'AbortError'
        ? 'Le délai de réponse du serveur est dépassé.'
        : 'Erreur de connexion à l\'API.';
      setMessages((prev) => [...prev, { role: 'assistant', content: message, isError: true }]);
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto flex h-dvh max-w-3xl flex-col overflow-hidden p-4">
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

      <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border border-slate-200 bg-white p-3 sm:p-4 space-y-4">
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
            <div className="min-w-0 max-w-[80%]">
              <div
                role={msg.isError ? 'alert' : undefined}
                className={`overflow-x-auto break-words rounded-lg p-3 whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#1E0A45] text-white'
                    : msg.isError
                      ? 'border border-red-200 bg-red-50 text-red-900'
                      : 'border border-slate-200 bg-[#F8FAFC]'
                }`}
              >
                {msg.content}
              </div>
                <div className="mt-1 flex justify-end">
                  {msg.role === 'assistant' && (
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(msg.content);
                      setCopiedIndex(index);
                      setTimeout(() => setCopiedIndex((v) => (v === index ? null : v)), 2000);
                    } catch {
                      // ignore clipboard errors silently
                    }
                  }}
                  className="rounded bg-slate-200 px-2 py-1 text-xs text-[#0B2545] hover:opacity-90"
                >
                  {copiedIndex === index ? 'Copié !' : 'Copier'}
                </button>
              )}
                </div>

              
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="animate-pulse rounded-lg border border-slate-200 bg-[#F8FAFC] p-3 text-slate-600">
              L&apos;agent réfléchit...
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
        <label htmlFor="voiceinsight-chat-input" className="sr-only">Message</label><input id="voiceinsight-chat-input" name="message" type="text"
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
