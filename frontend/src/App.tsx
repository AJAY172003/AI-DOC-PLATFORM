import { useCallback, useEffect, useState } from 'react';
import { LogOut, Sparkles } from 'lucide-react';
import { GoogleLogin } from './components/GoogleLogin';
import { SidebarNav } from './components/SidebarNav';
import { ChatPage } from './pages/ChatPage';
import { AgentPage } from './pages/AgentPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { DashboardPage } from './pages/DashboardPage';
import { EvalPage } from './pages/EvalPage';

export default function App() {
  const [activeTab, setActiveTab] = useState('chat');
  const [token, setToken] = useState(() => sessionStorage.getItem('docmind_google_token'));
  const login = useCallback((credential: string) => {
    sessionStorage.setItem('docmind_google_token', credential);
    setToken(credential);
  }, []);
  const logout = useCallback(() => {
    sessionStorage.removeItem('docmind_google_token');
    setToken(null);
    setActiveTab('chat');
  }, []);

  useEffect(() => {
    window.addEventListener('docmind-session-expired', logout);
    return () => window.removeEventListener('docmind-session-expired', logout);
  }, [logout]);

  if (!token) return <GoogleLogin onLogin={login} />;

  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden bg-ink-50">
      <div className="grain-overlay" />

      {/* Top bar */}
      <header className="flex-shrink-0 min-h-16 border-b border-ink-100/80 bg-white/90 backdrop-blur-md flex items-center px-4 sm:px-6 z-10 gap-4 shadow-[0_1px_0_rgba(42,38,34,0.03)]">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center shadow-[0_8px_18px_rgba(245,166,35,0.25)]">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="font-display text-xl leading-none text-ink-800 tracking-tight">DocMind</h1>
            <p className="hidden sm:block text-[11px] text-ink-400 mt-1">Document intelligence workspace</p>
          </div>
          <span className="hidden lg:inline-flex text-[10px] font-mono text-ink-500 bg-ink-100 px-2 py-0.5 rounded-full">
            AI-native
          </span>
        </div>

        <SidebarNav activeTab={activeTab} onTabChange={setActiveTab} />
        <button onClick={logout} aria-label="Sign out" title="Sign out" className="ml-auto md:ml-0 inline-flex items-center gap-2 rounded-xl p-2 text-ink-500 hover:bg-ink-100 hover:text-ink-800 text-sm"><LogOut className="h-4 w-4" /><span className="hidden lg:inline">Sign out</span></button>
      </header>

      {/* Main content */}
      <main className="flex-1 min-h-0 overflow-hidden pb-16 md:pb-0">
        {activeTab === 'chat' && <ChatPage />}
        {activeTab === 'agent' && <AgentPage />}
        {activeTab === 'documents' && (
          <div className="h-full overflow-y-auto">
            <DocumentsPage />
          </div>
        )}
        {activeTab === 'dashboard' && (
          <div className="h-full overflow-y-auto">
            <DashboardPage />
          </div>
        )}
        {activeTab === 'eval' && (
          <div className="h-full overflow-y-auto">
            <EvalPage />
          </div>
        )}
      </main>
    </div>
  );
}
