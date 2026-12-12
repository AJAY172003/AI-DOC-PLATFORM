import { useEffect, useRef, useState } from 'react';
import { Send, Loader2, Sparkles, User, BookOpen, FileSearch, ListChecks, MessageSquareText } from 'lucide-react';
import { MessageMarkdown } from './MessageMarkdown';
import clsx from 'clsx';
import type { ChatMessage } from '../types';
import { SourceCitations } from './SourceCitations';
import { GuardrailBadge } from './GuardrailBadge';
import { AnswerProgress } from './AnswerProgress';

interface ChatWindowProps {
  messages: ChatMessage[];
  loading: boolean;
  historyLoading?: boolean;
  onSend: (message: string) => void;
  readyCount: number;
  selectedCount: number;
}

export function ChatWindow({ messages, loading, historyLoading = false, onSend, readyCount, selectedCount }: ChatWindowProps) {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSubmit = () => {
    const trimmed = input.trim();
    if (!trimmed || loading || historyLoading) return;
    onSend(trimmed);
    setInput('');
    // Reset textarea height
    if (inputRef.current) inputRef.current.style.height = 'auto';
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    // Auto-resize
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  };

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="hidden md:flex items-center justify-between border-b border-[#edf0eb] px-7 py-4">
        <div><h2 className="text-sm font-semibold text-[#34453a]">Document chat</h2><p className="text-xs text-[#95a097] mt-1">Ask questions and explore your sources</p></div>
        <span className="inline-flex items-center gap-2 rounded-md bg-[#f3f7f2] px-3 py-2 text-xs text-[#718777]"><BookOpen className="w-3.5 h-3.5" /> {selectedCount ? `${selectedCount} selected` : `${readyCount} ready`}</span>
      </div>
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5 sm:space-y-6">
        {messages.length === 0 && (
          <div className="flex flex-col justify-center h-full max-w-xl mx-auto animate-fade-in">
            <div className="w-11 h-11 rounded-xl bg-[#edf4ec] flex items-center justify-center mb-5"><MessageSquareText className="w-5 h-5 text-[#709078]" /></div>
            <p className="text-[10px] tracking-[0.14em] font-bold uppercase text-[#a3aea3] mb-2">A place to think</p>
            <h2 className="font-display text-3xl sm:text-4xl text-[#34463a] mb-3">Start with a question.</h2>
            <p className="text-sm text-[#839087] leading-relaxed max-w-md">Ask about your documents and find the details you need, with references back to the source.</p>
            <div className="grid sm:grid-cols-2 gap-2.5 mt-8">
              {[
                { icon: ListChecks, label: 'Get the essentials', text: 'Summarize the key points in my documents.' },
                { icon: FileSearch, label: 'Dig a little deeper', text: 'What are the most important details in my documents?' },
              ].map(({ icon: Icon, label, text }) => (
                <button key={label} type="button" disabled={!readyCount || loading || historyLoading} onClick={() => onSend(text)} className="flex items-start gap-3 rounded-lg border border-[#e7ede6] p-3.5 text-left hover:border-[#c8d8c9] hover:bg-[#f9fbf8] transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                  <Icon className="w-4 h-4 text-[#83a089] shrink-0 mt-0.5" /><span><span className="block text-sm font-medium text-[#586c5d]">{label}</span><span className="block text-xs leading-relaxed text-[#a0aaa1] mt-1">{text}</span></span>
                </button>
              ))}
            </div>
            {!readyCount && <p className="text-xs text-[#a3ada3] mt-4">Upload a document to get started.</p>}
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={msg.id}
            className={clsx('flex gap-3 animate-slide-up', msg.role === 'user' ? 'justify-end' : '')}
            style={{ animationDelay: `${(i % 3) * 80}ms` }}
          >
            {msg.role === 'assistant' && (
              <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center mt-0.5">
                <Sparkles className="w-3.5 h-3.5 text-white" />
              </div>
            )}

            <div
              className={clsx(
                'min-w-0 max-w-[88%] rounded-2xl px-4 py-3',
                msg.role === 'user'
                  ? 'sm:max-w-[75%] bg-amber-50 border border-amber-100 text-ink-800'
                  : 'sm:max-w-[90%] bg-white border border-ink-100 shadow-sm'
              )}
            >
              {msg.role === 'assistant' ? (
                <div className="prose prose-sm max-w-none prose-headings:font-display prose-p:text-ink-700 prose-strong:text-ink-800 prose-code:text-amber-600 prose-code:bg-amber-50 prose-code:px-1 prose-code:rounded">
                  <MessageMarkdown content={msg.content} />
                </div>
              ) : (
                <p className="text-sm leading-relaxed">{msg.content}</p>
              )}

              {/* Source citations */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-3 pt-3 border-t border-ink-100">
                  <SourceCitations sources={msg.sources} />
                </div>
              )}

              {/* Guardrail badge */}
              {msg.guardrail && (
                <GuardrailBadge guardrail={msg.guardrail} />
              )}

              {/* Metadata footer */}
              {msg.role === 'assistant' && msg.tokens_used && (
                <div className="flex gap-3 mt-2 pt-2 border-t border-ink-50">
                  <span className="text-[10px] text-ink-300 font-mono">
                    {msg.tokens_used} tokens
                  </span>
                  <span className="text-[10px] text-ink-300 font-mono">
                    {msg.latency_ms?.toFixed(0)}ms
                  </span>
                </div>
              )}
            </div>

            {msg.role === 'user' && (
              <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-ink-200 flex items-center justify-center mt-0.5">
                <User className="w-3.5 h-3.5 text-ink-500" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex gap-3 animate-fade-in">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <div className="bg-white border border-ink-100 rounded-2xl px-4 py-3 shadow-sm flex items-center gap-3">
              <div className="flex gap-1.5">
                <span className="w-2 h-2 bg-ink-300 rounded-full animate-pulse-soft" />
                <span className="w-2 h-2 bg-ink-300 rounded-full animate-pulse-soft" style={{ animationDelay: '300ms' }} />
                <span className="w-2 h-2 bg-ink-300 rounded-full animate-pulse-soft" style={{ animationDelay: '600ms' }} />
              </div>
              <AnswerProgress mode="chat" />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="bg-white px-4 pb-4 sm:px-6 sm:pb-5 pt-2">
        <div className="flex items-end gap-3 max-w-3xl mx-auto border border-[#e3eae2] bg-[#fbfcfa] rounded-xl p-2 focus-within:border-[#9cb8a0] transition-colors">
          <textarea
            ref={inputRef}
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question about your documents..."
            rows={1}
            aria-label="Ask a question about your documents"
            disabled={historyLoading}
            className="flex-1 min-w-0 resize-none bg-transparent border-0 px-2 py-2.5 text-sm text-[#3e5043] placeholder:text-[#aab5ab] focus:outline-none"
          />
          <button
            onClick={handleSubmit}
            aria-label="Send message"
            disabled={!input.trim() || loading || historyLoading}
            className={clsx(
              'flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-200',
              input.trim() && !loading
                ? 'bg-[#63876b] text-white hover:bg-[#52775b] active:scale-95'
                : 'bg-[#edf1ec] text-[#b6c1b6] cursor-not-allowed'
            )}
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
        <p className="max-w-3xl mx-auto text-center text-[11px] text-[#a6b0a6] mt-2">Answers are based on your documents. Check sources for important details.</p>
      </div>
    </div>
  );
}
