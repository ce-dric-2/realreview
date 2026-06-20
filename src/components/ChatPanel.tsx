'use client';

import React, { useMemo, useRef, useState } from 'react';
import { SearchResult, ChatMessage, AISummary } from '@/lib/types';

interface ChatPanelProps {
  keyword: string;
  result: SearchResult;
}

const PLACEHOLDER = '특이사항 없음';

// Build suggested questions grounded in this search's actual findings, so the
// chips reference the real pros/cons the analysis surfaced instead of generic
// text. Falls back to keyword-based prompts when the summary is empty.
function buildSuggestions(keyword: string, summary: AISummary): string[] {
  const out: string[] = [];
  const pro = summary.keyPros.find(p => p && p !== PLACEHOLDER);
  const neg = summary.keyNegatives.find(n => n && n !== PLACEHOLDER);

  if (pro) out.push(`'${pro}' 진짜 그래?`);
  if (neg) out.push(`'${neg}' 불만 많아?`);
  if (out.length === 0) out.push(`${keyword} 장점이 뭐야?`);
  out.push(`${keyword} 살 만해?`);
  out.push('광고·바이럴 같은 글 있어?');

  // De-dupe and cap to keep the chip row tidy.
  return [...new Set(out)].slice(0, 4);
}

export default function ChatPanel({ keyword, result }: ChatPanelProps) {
  const suggestions = useMemo(
    () => buildSuggestions(keyword, result.summary),
    [keyword, result.summary]
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
    });
  };

  const send = async (question: string) => {
    const q = question.trim();
    if (q.length < 2 || isSending) return;

    setError('');
    const history = messages;
    const userMsg: ChatMessage = {
      role: 'user',
      content: q,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsSending(true);
    scrollToBottom();

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keyword,
          question: q,
          summary: result.summary,
          posts: result.posts,
          history,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'AI 응답에 실패했습니다.');

      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: data.answer, timestamp: new Date() },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsSending(false);
      scrollToBottom();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    send(input);
  };

  return (
    <div className="bg-white rounded-xl border border-neutral-200 p-6 mt-8">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-xl">💬</span>
        <h2 className="font-rounded text-lg font-semibold text-neutral-900">
          후기에 대해 물어보기
        </h2>
      </div>
      <p className="text-sm text-neutral-500 mb-4">
        수집된 “{keyword}” 후기를 근거로 AI가 답합니다.
      </p>

      {messages.length === 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {suggestions.map(s => (
            <button
              key={s}
              onClick={() => send(s)}
              disabled={isSending}
              className="px-3 py-1.5 text-sm rounded-full border border-neutral-300 text-neutral-700 bg-white hover:border-neutral-900 hover:bg-neutral-900 hover:text-white disabled:opacity-50 transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {messages.length > 0 && (
        <div
          ref={listRef}
          className="max-h-96 overflow-y-auto space-y-3 mb-4 pr-1"
        >
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-neutral-900 text-white rounded-br-sm'
                    : 'bg-neutral-100 text-neutral-800 rounded-bl-sm'
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
          {isSending && (
            <div className="flex justify-start">
              <div className="bg-neutral-100 text-neutral-500 rounded-2xl rounded-bl-sm px-4 py-2 text-sm">
                <span className="inline-flex gap-1">
                  분석 중
                  <span className="animate-pulse">…</span>
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {error && <p className="text-red-600 text-sm mb-2">{error}</p>}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={`예: ${keyword} 추천해? 단점은 뭐야?`}
          disabled={isSending}
          className="flex-1 px-4 py-2.5 border border-neutral-300 bg-neutral-50 rounded-full focus:outline-none focus:border-neutral-900 focus:bg-white disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isSending || input.trim().length < 2}
          className="bg-neutral-900 text-white px-5 py-2.5 rounded-full font-medium hover:bg-black disabled:bg-neutral-300 transition-colors"
        >
          전송
        </button>
      </form>
    </div>
  );
}
