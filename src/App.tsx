import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAppStore } from '@/store/appStore';
import { subscribeAuth, isFirebaseConfigured } from '@/lib/firebase';
import { subscribeLeads } from '@/services/leadService';
import { startEmailScheduler, stopEmailScheduler } from '@/services/schedulerService';
import { isSmtpConfigured } from '@/services/emailService';
import { canSendViaSmtp } from '@/services/smtpBridge';
import Layout from '@/components/Layout';
import LoginPage from '@/pages/LoginPage';
import DashboardPage from '@/pages/DashboardPage';
import ExtractPage from '@/pages/ExtractPage';
import LeadsPage from '@/pages/LeadsPage';
import SettingsPage from '@/pages/SettingsPage';

export default function App() {
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const setLeads = useAppStore((s) => s.setLeads);
  const setLoading = useAppStore((s) => s.setLoading);
  const leads = useAppStore((s) => s.leads);
  const gmailToken = useAppStore((s) => s.gmailToken);

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setLoading(false);
      const saved = localStorage.getItem('leadflow_demo_user');
      if (saved === '1') {
        setUser({
          uid: 'local-demo-user',
          email: 'demo@leadflow.local',
          displayName: 'Usuário Demo',
        } as import('firebase/auth').User);
      }
      return;
    }
    const unsub = subscribeAuth((u) => {
      setUser(u);
      setLoading(false);
      if (u) {
        const token = localStorage.getItem('gmail_access_token');
        useAppStore.getState().setGmailToken(token);
      }
    });
    return unsub;
  }, [setUser, setLoading]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    const unsub = subscribeLeads(user.uid, (data) => {
      setLeads(data);
      setLoading(false);
    });
    return unsub;
  }, [user, setLeads, setLoading]);

  const settings = useAppStore((s) => s.settings);

  useEffect(() => {
    const smtpReady = isSmtpConfigured(settings) && canSendViaSmtp();
    if (!user || (!gmailToken && !smtpReady)) {
      stopEmailScheduler();
      return;
    }
    startEmailScheduler(
      () => useAppStore.getState().leads,
      () => useAppStore.getState().settings,
      () => useAppStore.getState().gmailToken
    );
    return () => stopEmailScheduler();
  }, [user, gmailToken, settings.smtpUser, settings.smtpPassword, leads.length]);

  if (!user) {
    return <LoginPage />;
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/extrair" element={<ExtractPage />} />
        <Route path="/leads" element={<LeadsPage />} />
        <Route path="/configuracoes" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
