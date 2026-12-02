import { useEffect, useRef, useState } from 'react';
import { Sparkles, ShieldCheck } from 'lucide-react';

declare global {
  interface Window {
    google?: { accounts: { id: {
      initialize: (config: { client_id: string; callback: (response: { credential: string }) => void }) => void;
      renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
    } } };
  }
}

export function GoogleLogin({ onLogin }: { onLogin: (credential: string) => void }) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    const render = () => {
      if (cancelled || !window.google || !buttonRef.current) return;
      window.google.accounts.id.initialize({ client_id: clientId, callback: ({ credential }) => onLogin(credential) });
      buttonRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(buttonRef.current, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', width: 280 });
    };
    if (window.google) render();
    else {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = render;
      script.onerror = () => setError('Could not load Google sign-in. Check your connection and try again.');
      document.head.appendChild(script);
      return () => { cancelled = true; script.remove(); };
    }
    return () => { cancelled = true; };
  }, [clientId, onLogin]);

  return (
    <div className="min-h-[100dvh] flex items-center justify-center px-4 bg-ink-50">
      <div className="w-full max-w-md rounded-3xl border border-ink-100 bg-white p-8 sm:p-10 text-center shadow-[0_20px_60px_rgba(42,38,34,0.08)]">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-white shadow-lg shadow-amber-500/20"><Sparkles className="h-6 w-6" /></div>
        <p className="text-xs uppercase tracking-[0.18em] font-medium text-amber-600 mb-3">Your document workspace</p>
        <h1 className="font-display text-3xl text-ink-800 mb-3">Welcome to DocMind</h1>
        <p className="text-sm leading-relaxed text-ink-500 mb-8">Sign in to upload documents, ask questions, and explore insights in your own workspace.</p>
        {!clientId ? <p className="text-sm text-red-600">Google sign-in is not configured. Set VITE_GOOGLE_CLIENT_ID to continue.</p> : <div ref={buttonRef} className="flex justify-center min-h-[44px]" />}
        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
        <div className="mt-8 flex items-center justify-center gap-2 text-xs text-ink-400"><ShieldCheck className="h-4 w-4" /> Your documents stay in your account</div>
      </div>
    </div>
  );
}
