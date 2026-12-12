import { MessageSquare, FileText, BarChart3, Bot, FlaskConical, Settings } from 'lucide-react';
import clsx from 'clsx';

interface NavItem {
  id: string;
  label: string;
  icon: typeof MessageSquare;
}

const navItems: NavItem[] = [
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'agent', label: 'Agent', icon: Bot },
  { id: 'documents', label: 'Documents', icon: FileText },
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'eval', label: 'Eval', icon: FlaskConical },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface SidebarNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function SidebarNav({ activeTab, onTabChange }: SidebarNavProps) {
  const navButtons = (mobile = false) => navItems.map((item) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id;
    return (
      <button
        key={item.id}
        onClick={() => onTabChange(item.id)}
        aria-current={isActive ? 'page' : undefined}
        className={clsx(
          mobile
            ? 'relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium transition-colors'
            : 'flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200',
          isActive
            ? mobile
              ? 'text-[#4d7258]'
              : 'bg-[#edf3ed] text-[#45634d]'
            : 'text-[#778179] hover:text-[#35483a] hover:bg-[#f5f7f4]'
        )}
      >
        {mobile && isActive && <span className="absolute top-0 h-0.5 w-7 rounded-full bg-[#71947a]" />}
        <Icon className={clsx(mobile ? 'w-4 h-4' : 'w-4 h-4')} />
        <span className={mobile ? 'truncate max-w-full px-1' : ''}>{item.label}</span>
      </button>
    );
  });

  return (
    <>
      <nav className="hidden md:flex flex-row gap-1 ml-auto" aria-label="Primary navigation">
        {navButtons()}
      </nav>
      <nav className="fixed inset-x-0 bottom-0 z-40 flex md:hidden h-16 border-t border-ink-100 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(42,38,34,0.06)]" aria-label="Primary navigation">
        {navButtons(true)}
      </nav>
    </>
  );
}
