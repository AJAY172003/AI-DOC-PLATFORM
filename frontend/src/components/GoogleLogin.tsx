import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, Check, FileText, MessageSquareText, Search, Sparkles } from 'lucide-react';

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
      window.google.accounts.id.renderButton(buttonRef.current, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular', width: 300 });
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
    <div className="login-page">
      <div className="login-main">
        <header className="login-header">
          <div className="login-brand"><span className="login-brand-mark"><BookOpen size={18} strokeWidth={2.2} /></span><span>DocMind<span className="login-brand-dot">.</span></span></div>
          <span className="login-header-label">DOCUMENT INTELLIGENCE</span>
        </header>

        <main className="login-content">
          <div className="login-form">
            <p className="login-eyebrow"><span /> YOUR WORKSPACE</p>
            <h1>Make more of<br /><em>what you read.</em></h1>
            <p className="login-description">A quieter way to work through your documents. Find the details, ask better questions, and keep your sources close.</p>

            <div className="login-divider" />
            <div className="login-signin-heading">Get started with DocMind <ArrowUpRight size={17} /></div>
            <p className="login-signin-copy">Sign in to open your personal workspace.</p>
            {!clientId ? <p className="login-error" role="alert">Google sign-in is not configured. Set VITE_GOOGLE_CLIENT_ID to continue.</p> : <div ref={buttonRef} className="login-google-button" />}
            {error && <p role="alert" className="login-error">{error}</p>}
            <p className="login-account-note">Your documents are associated with your account.</p>
          </div>
        </main>
        <footer className="login-footer"><span>© {new Date().getFullYear()} DocMind</span><span>Made for curious minds.</span></footer>
      </div>

      <aside className="login-showcase" aria-label="An example of working with documents in DocMind">
        <div className="login-showcase-top"><span>YOUR READING, REIMAGINED</span><span>DOCMIND / WORKSPACE</span></div>
        <div className="login-showcase-inner">
          <div className="login-showcase-intro"><p>Less searching. More understanding.</p><h2>A little clarity<br />goes a long way.</h2></div>
          <div className="login-preview">
            <div className="login-preview-bar"><div className="login-preview-dots"><i /><i /><i /></div><span>Workspace preview</span><span className="login-preview-example">EXAMPLE</span></div>
            <div className="login-preview-body">
              <div className="login-preview-sidebar"><div className="login-preview-sidebar-title">YOUR DOCUMENTS <span>1</span></div><div className="login-preview-file"><span><FileText size={16} /></span><div><strong>Research notes.pdf</strong><small>Ready to explore</small></div><Check size={13} /></div><div className="login-preview-sidebar-line" /><p>All your thinking,<br />in one place.</p></div>
              <div className="login-preview-chat"><div className="login-preview-chat-title"><span><MessageSquareText size={15} /></span><div><strong>Ask your documents</strong><small>Answers, with context</small></div></div><div className="login-preview-question">What are the main takeaways?</div><div className="login-preview-answer"><div className="login-preview-spark"><Sparkles size={13} /></div><div><p>Here’s a quick overview of the key ideas in your document.</p><div className="login-preview-lines"><span /><span /><span /></div><div className="login-preview-source"><BookOpen size={12} /> Research notes.pdf <span>·</span> Source</div></div></div><div className="login-preview-input"><Search size={14} /> Ask a question about your documents <span>↵</span></div></div>
            </div>
          </div>
          <div className="login-showcase-caption"><span className="login-caption-icon"><FileText size={17} /></span><div><strong>From document to understanding.</strong><p>Upload a file and start a conversation with it.</p></div></div>
        </div>
        <div className="login-showcase-bottom"><span>READ</span><span>ASK</span><span>UNDERSTAND</span></div>
      </aside>
    </div>
  );
}
