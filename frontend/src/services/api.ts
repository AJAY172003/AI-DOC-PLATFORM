import axios from 'axios';
import type { AgentResponse, ChatMessage, ChatResponse, Conversation, DocumentItem, MetricEntry, MetricsSummary } from '../types';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

export interface GeminiKeyInfo {
  id: string;
  label: string;
  last_four: string;
  selected: boolean;
  requests_today: number;
  requests_last_minute: number;
}

export async function listGeminiKeys(): Promise<GeminiKeyInfo[]> {
  return (await api.get<GeminiKeyInfo[]>('/gemini-keys/')).data;
}
export async function addGeminiKey(label: string, apiKey: string): Promise<void> {
  await api.post('/gemini-keys/', { label, api_key: apiKey });
}
export async function selectGeminiKey(id: string): Promise<void> {
  await api.post(`/gemini-keys/${id}/select`);
}
export async function useSharedGeminiKey(): Promise<void> {
  await api.post('/gemini-keys/use-shared');
}
export async function deleteGeminiKey(id: string): Promise<void> {
  await api.delete(`/gemini-keys/${id}`);
}

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('docmind_google_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401) {
    sessionStorage.removeItem('docmind_google_token');
    window.dispatchEvent(new Event('docmind-session-expired'));
  }
  return Promise.reject(error);
});

// ── Documents ──

export async function uploadDocument(file: File): Promise<DocumentItem> {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post<DocumentItem>(
    '/documents/upload',
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return data;
}

export async function listDocuments(): Promise<DocumentItem[]> {
  const { data } = await api.get<DocumentItem[]>('/documents/');
  return data;
}

export async function deleteDocument(id: string): Promise<void> {
  await api.delete(`/documents/${id}`);
}

// ── Agent ──

export async function sendAgentMessage(
  question: string,
  documentIds?: string[]
): Promise<AgentResponse> {
  const { data } = await api.post<AgentResponse>('/agent/', {
    question,
    document_ids: documentIds?.length ? documentIds : null,
  });
  return data;
}

// ── Chat ──

export async function sendMessage(
  question: string,
  documentIds?: string[],
  conversationId?: string,
): Promise<ChatResponse> {
  const { data } = await api.post<ChatResponse>('/chat/', {
    question,
    document_ids: documentIds?.length ? documentIds : null,
    conversation_id: conversationId ?? null,
  });
  return data;
}

export async function listConversations(): Promise<Conversation[]> {
  const { data } = await api.get<Conversation[]>('/chat/conversations');
  return data;
}

export async function createConversation(): Promise<Conversation> {
  const { data } = await api.post<Conversation>('/chat/conversations');
  return data;
}

export async function getConversationMessages(id: string): Promise<ChatMessage[]> {
  const { data } = await api.get<ChatMessage[]>(`/chat/conversations/${id}/messages`);
  return data.map((message) => ({ ...message, timestamp: new Date(message.timestamp) }));
}

export async function deleteConversation(id: string): Promise<void> {
  await api.delete(`/chat/conversations/${id}`);
}

// ── Metrics ──

export async function getMetricsSummary(): Promise<MetricsSummary> {
  const { data } = await api.get<MetricsSummary>('/metrics/summary');
  return data;
}

export async function getRecentMetrics(limit = 50): Promise<MetricEntry[]> {
  const { data } = await api.get<MetricEntry[]>(`/metrics/recent?limit=${limit}`);
  return data;
}

// ── Evaluation ──

export async function triggerEval(): Promise<{ message: string; status: string }> {
  const { data } = await api.post('/eval/run');
  return data;
}

export async function getEvalStatus(): Promise<{
  status: string;
  message: string;
  results: any | null;
}> {
  const { data } = await api.get('/eval/status');
  return data;
}

export async function clearEvalResults(): Promise<void> {
  await api.delete('/eval/results');
}
