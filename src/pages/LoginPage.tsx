import { useState } from 'react';
import { Sparkles, Mail, Shield, Cloud } from 'lucide-react';
import { signInWithGoogle, isFirebaseConfigured } from '@/lib/firebase';
import { useAppStore } from '@/store/appStore';

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const setUser = useAppStore((s) => s.setUser);
  const setGmailToken = useAppStore((s) => s.setGmailToken);

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      if (!isFirebaseConfigured()) {
        const mockUser = {
          uid: 'local-demo-user',
          email: 'demo@leadflow.local',
          displayName: 'Usuário Demo',
        } as import('firebase/auth').User;
        setUser(mockUser);
        setGmailToken(null);
        localStorage.setItem('leadflow_demo_user', '1');
        return;
      }
      const user = await signInWithGoogle();
      setUser(user);
      const token = localStorage.getItem('gmail_access_token');
      setGmailToken(token);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao entrar com Google');
    } finally {
      setLoading(false);
    }
  };

  const handleLocalDemo = () => {
    const mockUser = {
      uid: 'local-demo-user',
      email: 'demo@leadflow.local',
      displayName: 'Usuário Demo',
    } as import('firebase/auth').User;
    localStorage.setItem('leadflow_demo_user', '1');
    setUser(mockUser);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surface-900 p-6">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 top-1/4 h-96 w-96 rounded-full bg-brand-600/20 blur-3xl" />
        <div className="absolute -right-32 bottom-1/4 h-96 w-96 rounded-full bg-purple-600/15 blur-3xl" />
      </div>

      <div className="glass-card relative z-10 w-full max-w-md p-10">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-glow">
            <Sparkles className="h-8 w-8 text-white" />
          </div>
          <h1 className="font-display text-3xl font-bold">LeadFlow</h1>
          <p className="mt-2 text-slate-400">
            Extraia leads com IA, categorize e envie emails automáticos pelo Gmail
          </p>
        </div>

        <ul className="mb-8 space-y-3 text-sm text-slate-400">
          <li className="flex items-center gap-3">
            <Sparkles className="h-4 w-4 text-brand-400" />
            Extração inteligente de leads em qualquer texto
          </li>
          <li className="flex items-center gap-3">
            <Mail className="h-4 w-4 text-brand-400" />
            Emails de aniversário e renovação de apólice
          </li>
          <li className="flex items-center gap-3">
            <Cloud className="h-4 w-4 text-brand-400" />
            Sincronização na nuvem com Firebase
          </li>
          <li className="flex items-center gap-3">
            <Shield className="h-4 w-4 text-brand-400" />
            Login seguro com conta Google / Gmail
          </li>
        </ul>

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="btn-primary w-full py-3"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="currentColor"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="currentColor"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="currentColor"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          {loading ? 'Conectando...' : 'Entrar com Google / Gmail'}
        </button>

        {!isFirebaseConfigured() && (
          <>
            <p className="mt-4 text-center text-xs text-amber-400/90">
              Firebase não configurado — use o modo demo local
            </p>
            <button
              type="button"
              onClick={handleLocalDemo}
              className="btn-secondary mt-3 w-full"
            >
              Continuar em modo demo
            </button>
          </>
        )}
      </div>
    </div>
  );
}
