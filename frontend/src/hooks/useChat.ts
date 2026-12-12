import { useCallback, useEffect, useState } from 'react';
import type { ChatMessage, Conversation } from '../types';
import { createConversation, deleteConversation, getConversationMessages, listConversations, sendMessage } from '../services/api';

let msgCounter = 0;
const genId = () => `msg_${Date.now()}_${++msgCounter}`;

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [historyAvailable, setHistoryAvailable] = useState(true);

  useEffect(() => {
    let active = true;
    listConversations().then((items) => { if (active) setConversations(items); })
      .catch(() => { if (active) setHistoryAvailable(false); })
      .finally(() => { if (active) setHistoryLoading(false); });
    return () => { active = false; };
  }, []);

  const select = useCallback(async (id: string) => {
    if (loading || historyLoading) return;
    setHistoryLoading(true);
    setError(null);
    try {
      const history = await getConversationMessages(id);
      setMessages(history);
      setActiveId(id);
    } catch {
      setError('Could not open this chat. Please try again.');
    } finally { setHistoryLoading(false); }
  }, [loading, historyLoading]);

  const newChat = useCallback(() => {
    if (loading || historyLoading) return;
    setMessages([]);
    setActiveId(null);
    setError(null);
  }, [loading, historyLoading]);

  const removeChat = useCallback(async (id: string) => {
    if (loading || historyLoading) return;
    setHistoryLoading(true);
    try {
      await deleteConversation(id);
      setConversations((items) => items.filter((item) => item.id !== id));
      if (activeId === id) { setActiveId(null); setMessages([]); }
      setError(null);
    } catch { setError('Could not delete this chat. Please try again.'); }
    finally { setHistoryLoading(false); }
  }, [activeId, loading, historyLoading]);

  const send = useCallback(async (question: string, documentIds?: string[]) => {
    if (loading || historyLoading) return;
    setMessages((prev) => [...prev, { id: genId(), role: 'user', content: question, timestamp: new Date() }]);
    setLoading(true);
    setError(null);
    try {
      let id = activeId;
      if (!id && historyAvailable) {
        const conversation = await createConversation();
        id = conversation.id;
        setActiveId(id);
        setConversations((items) => [conversation, ...items]);
      }
      const response = await sendMessage(question, documentIds, id ?? undefined);
      setMessages((prev) => [...prev, {
        id: genId(), role: 'assistant', content: response.answer, sources: response.sources,
        tokens_used: response.tokens_used, latency_ms: response.latency_ms,
        guardrail: response.guardrail, timestamp: new Date(),
      }]);
      if (historyAvailable) listConversations().then(setConversations).catch(() => {});
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Failed to get response';
      setError(msg);
      setMessages((prev) => [...prev, { id: genId(), role: 'assistant', content: `Error: ${msg}`, timestamp: new Date() }]);
    } finally { setLoading(false); }
  }, [activeId, loading, historyLoading, historyAvailable]);

  return { messages, conversations, activeId, loading, historyLoading, historyAvailable, error, send, select, newChat, removeChat };
}
