import type { Lead, ExtractedLead } from '@/types/lead';
import {
  getDb,
  collection,
  doc,
  setDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
} from '@/lib/firebase';
import { getStorageMode } from '@/lib/storageMode';
import {
  loadLeadsLocal,
  upsertLeadLocal,
  deleteLeadLocal,
} from '@/lib/localStore';
import { useAppStore } from '@/store/appStore';

function generateId(): string {
  return crypto.randomUUID();
}

function notifyLeadsChanged(userId: string): void {
  window.dispatchEvent(
    new CustomEvent('leadflow-leads-updated', { detail: { userId } })
  );
}

async function fetchLeadsFromServer(userId: string): Promise<Lead[]> {
  const res = await fetch(`/api/leads?userId=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error('Falha ao carregar leads do servidor local');
  const data = (await res.json()) as { leads: Lead[] };
  return data.leads ?? [];
}

async function saveLeadsToServer(leads: Lead[]): Promise<void> {
  const res = await fetch('/api/leads/batch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ leads }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || 'Falha ao salvar no servidor');
  }
}

async function deleteLeadFromServer(id: string): Promise<void> {
  const res = await fetch(`/api/leads/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Falha ao remover lead do servidor');
}

function refreshStoreLeads(userId: string): void {
  const mode = getStorageMode();
  if (mode === 'local-server') {
    fetchLeadsFromServer(userId)
      .then((leads) => useAppStore.getState().setLeads(leads))
      .catch(console.error);
  } else if (mode === 'local-browser') {
    useAppStore.getState().setLeads(loadLeadsLocal(userId));
  }
}

export function extractedToLead(
  extracted: ExtractedLead,
  userId: string,
  origemTexto?: string
): Lead {
  const now = new Date().toISOString();
  return {
    id: generateId(),
    userId,
    ...extracted,
    status: 'ativo',
    origemTexto,
    createdAt: now,
    updatedAt: now,
  };
}

export async function fetchLeads(userId: string): Promise<Lead[]> {
  const mode = getStorageMode();
  if (mode === 'firebase') {
    const db = getDb();
    const q = query(
      collection(db, 'leads'),
      where('userId', '==', userId),
      orderBy('updatedAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Lead));
  }
  if (mode === 'local-server') return fetchLeadsFromServer(userId);
  return loadLeadsLocal(userId);
}

export function subscribeLeads(
  userId: string,
  callback: (leads: Lead[]) => void
): () => void {
  const mode = getStorageMode();

  if (mode === 'local-browser') {
    callback(loadLeadsLocal(userId));
    const onUpdate = () => callback(loadLeadsLocal(userId));
    window.addEventListener('leadflow-leads-updated', onUpdate);
    return () => window.removeEventListener('leadflow-leads-updated', onUpdate);
  }

  if (mode === 'local-server') {
    fetchLeadsFromServer(userId).then(callback).catch(() => callback([]));
    const onUpdate = () => {
      fetchLeadsFromServer(userId).then(callback).catch(() => callback([]));
    };
    window.addEventListener('leadflow-leads-updated', onUpdate);
    const interval = setInterval(onUpdate, 5000);
    return () => {
      window.removeEventListener('leadflow-leads-updated', onUpdate);
      clearInterval(interval);
    };
  }

  const db = getDb();
  const q = query(
    collection(db, 'leads'),
    where('userId', '==', userId),
    orderBy('updatedAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Lead)));
    },
    (err) => {
      console.error('Firestore:', err);
      callback([]);
    }
  );
}

export async function saveLead(lead: Lead): Promise<void> {
  const updated = { ...lead, updatedAt: new Date().toISOString() };
  const mode = getStorageMode();

  if (mode === 'local-browser') {
    upsertLeadLocal(updated);
    notifyLeadsChanged(lead.userId);
    refreshStoreLeads(lead.userId);
    return;
  }
  if (mode === 'local-server') {
    await saveLeadsToServer([updated]);
    notifyLeadsChanged(lead.userId);
    refreshStoreLeads(lead.userId);
    return;
  }
  const db = getDb();
  await setDoc(doc(db, 'leads', lead.id), updated);
}

export async function saveLeadsBatch(leads: Lead[]): Promise<{ mode: string }> {
  if (leads.length === 0) return { mode: getStorageMode() };
  const userId = leads[0].userId;
  const mode = getStorageMode();
  const now = new Date().toISOString();
  const withDates = leads.map((l) => ({ ...l, updatedAt: now }));

  if (mode === 'local-browser') {
    withDates.forEach(upsertLeadLocal);
    notifyLeadsChanged(userId);
    refreshStoreLeads(userId);
    return { mode };
  }
  if (mode === 'local-server') {
    await saveLeadsToServer(withDates);
    notifyLeadsChanged(userId);
    refreshStoreLeads(userId);
    return { mode };
  }
  await Promise.all(withDates.map(saveLead));
  return { mode };
}

export async function removeLead(id: string, userId: string): Promise<void> {
  const mode = getStorageMode();

  if (mode === 'local-browser') {
    deleteLeadLocal(id);
    notifyLeadsChanged(userId);
    refreshStoreLeads(userId);
    return;
  }
  if (mode === 'local-server') {
    await deleteLeadFromServer(id);
    notifyLeadsChanged(userId);
    refreshStoreLeads(userId);
    return;
  }
  const db = getDb();
  await deleteDoc(doc(db, 'leads', id));
}
