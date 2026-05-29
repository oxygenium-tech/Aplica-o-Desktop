import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Sparkles,
  Users,
  Settings,
  LogOut,
  Cloud,
} from 'lucide-react';
import { useAppStore } from '@/store/appStore';
import { signOutUser } from '@/lib/firebase';
import { getStorageModeLabel } from '@/lib/storageMode';
import { canSendViaSmtp } from '@/services/smtpBridge';

const nav = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/extrair', icon: Sparkles, label: 'Extrair com IA' },
  { to: '/leads', icon: Users, label: 'Leads' },
  { to: '/configuracoes', icon: Settings, label: 'Configurações' },
];

export default function Layout() {
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const setGmailToken = useAppStore((s) => s.setGmailToken);

  const handleLogout = async () => {
    try {
      await signOutUser();
    } catch {
      /* local mode */
    }
    localStorage.removeItem('leadflow_demo_user');
    setUser(null);
    setGmailToken(null);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-surface-900">
      <aside className="flex w-64 shrink-0 flex-col border-r border-white/5 bg-surface-800/50">
        <div className="border-b border-white/5 p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-glow">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold tracking-tight">LeadFlow</h1>
              <p className="text-xs text-slate-500">Gestão inteligente</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {nav.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-600/20 text-brand-300'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/5 p-4">
          <div className="mb-2 flex items-center gap-2 rounded-lg bg-surface-700/50 px-3 py-2 text-xs text-slate-400">
            <Cloud className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate" title={getStorageModeLabel()}>
              {getStorageModeLabel()}
            </span>
          </div>
          <div className="mb-3 text-xs text-slate-500">
            E-mail: {canSendViaSmtp() ? 'ativo' : 'indisponível'}
          </div>
          {user && (
            <div className="mb-3 truncate text-xs text-slate-500" title={user.email ?? ''}>
              {user.displayName || user.email}
            </div>
          )}
          <button type="button" onClick={handleLogout} className="btn-secondary w-full text-xs">
            <LogOut className="h-3.5 w-3.5" />
            Sair
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
