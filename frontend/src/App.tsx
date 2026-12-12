import { useCallback, useEffect, useState } from 'react';
import { BookOpen, LogOut } from 'lucide-react';
import { GoogleLogin } from './components/GoogleLogin';
import { SidebarNav } from './components/SidebarNav';
import { ChatPage } from './pages/ChatPage';
import { AgentPage } from './pages/AgentPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { DashboardPage } from './pages/DashboardPage';
import { EvalPage } from './pages/EvalPage';
import { GeminiKeys } from './components/GeminiKeys';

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
    <div className="h-[100dvh] flex flex-col overflow-hidden bg-[#f7f8f6]">

      {/* Top bar */}
      <header className="flex-shrink-0 h-16 border-b border-[#e9ede8] bg-white flex items-center px-4 sm:px-6 z-10 gap-4">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-lg bg-[#c9875a] flex items-center justify-center">
            <BookOpen className="w-[18px] h-[18px] text-white" />
          </div>
          <div>
            <h1 className="font-body font-bold text-lg leading-none text-[#27332c] tracking-tight">DocMind<span className="text-[#c9875a]">.</span></h1>
            <p className="hidden sm:block text-[11px] text-[#89938b] mt-1">Your document workspace</p>
          </div>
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
        {activeTab === 'settings' && (
          <div className="h-full overflow-y-auto"><div className="max-w-5xl mx-auto py-6 sm:py-8 px-4 sm:px-6"><h1 className="font-display text-3xl text-ink-800 mb-6">Settings</h1><GeminiKeys /></div></div>
        )}
      </main>
    </div>
  );
}
