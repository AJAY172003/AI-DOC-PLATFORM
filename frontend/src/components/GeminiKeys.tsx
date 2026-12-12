import { useEffect, useState } from 'react';
import { addGeminiKey, deleteGeminiKey, listGeminiKeys, selectGeminiKey, useSharedGeminiKey } from '../services/api';
import type { GeminiKeyInfo } from '../services/api';

export function GeminiKeys() {
  const [keys, setKeys] = useState<GeminiKeyInfo[]>([]);
  const [label, setLabel] = useState('');
  const [secret, setSecret] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  async function refresh() { setKeys(await listGeminiKeys()); setLoaded(true); }
  useEffect(() => { refresh().catch(() => setError('Could not load Gemini keys. Check the backend setup.')); }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true); setError('');
    try { await action(); await refresh(); }
    catch (err: any) { setError(typeof err.response?.data?.detail === 'string' ? err.response.data.detail : 'Could not update Gemini keys.'); }
    finally { setBusy(false); }
  }

  return <section className="mb-8 rounded-2xl border border-ink-100 bg-white p-5 shadow-sm">
    <h2 className="text-base font-semibold text-ink-800">Gemini API keys</h2>
    <p className="mt-1 text-sm text-ink-500">Chat and agent use the shared key by default and automatically try your saved keys if it reaches quota. Select a personal key to use it first.</p>
    <p className="mt-2 text-xs leading-relaxed text-ink-400">Counts below are chat and agent requests started in this app, not Gemini API calls or remaining quota. One request may make multiple Gemini calls. Google applies limits per project and model. View actual usage in <a className="underline" href="https://aistudio.google.com/usage" target="_blank" rel="noreferrer">Google AI Studio</a>.</p>
    {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
    <form className="mt-4 flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); const name = label.trim(); const value = secret.trim(); if (!name || !value) return; run(async () => { await addGeminiKey(name, value); setSecret(''); setLabel(''); }); }}>
      <input aria-label="Key label" placeholder="Key label" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={100} className="min-w-[120px] flex-1 rounded-lg border border-ink-200 px-3 py-2 text-sm" />
      <input aria-label="Gemini API key" type="password" autoComplete="off" placeholder="Gemini API key" value={secret} onChange={(e) => setSecret(e.target.value)} className="min-w-[160px] flex-1 rounded-lg border border-ink-200 px-3 py-2 text-sm" />
      <button disabled={busy || !label.trim() || !secret.trim()} className="rounded-lg bg-[#63876b] px-4 py-2 text-sm text-white disabled:opacity-50">Save key</button>
    </form>
    {loaded && <div className="mt-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink-100 p-3 text-sm">
        <span>Shared backend key {!keys.some((key) => key.selected) && <span className="text-emerald-600">· Selected</span>}</span>
        <button disabled={busy || !keys.some((key) => key.selected)} onClick={() => run(useSharedGeminiKey)} className="text-xs text-[#52775b] disabled:opacity-40">Use shared key</button>
      </div>
      {keys.map((key) => <div key={key.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink-100 p-3 text-sm">
        <div><p className="font-medium text-ink-700">{key.label} · ••••{key.last_four} {key.selected && <span className="text-emerald-600">· Selected</span>}</p><p className="mt-1 text-xs text-ink-400">App requests: {key.requests_last_minute} in the last minute · {key.requests_today} today (Pacific time)</p></div>
        <div className="flex gap-3"><button disabled={busy || key.selected} onClick={() => run(() => selectGeminiKey(key.id))} className="text-xs text-[#52775b] disabled:opacity-40">Use key</button><button disabled={busy} onClick={() => { if (window.confirm(`Delete ${key.label}?`)) run(() => deleteGeminiKey(key.id)); }} className="text-xs text-red-600 disabled:opacity-40">Delete</button></div>
      </div>)}
    </div>}
  </section>;
}
