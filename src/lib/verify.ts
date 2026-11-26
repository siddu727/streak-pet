import AsyncStorage from '@react-native-async-storage/async-storage';

export type Challenge = { challenge: string; issuedAt: number; token: string; windowMs: number };
export type Session = { data: string; sig: string };
export type Verdict = { verdict: 'pass' | 'fail' | 'retry'; reason: string; hype: string; session?: Session; ml?: number };

// Relative URL: the dev server in development, the expo-router "origin" in app.json (EAS Hosting) in builds.
async function call<T>(body: object): Promise<T> {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 45_000);
  try {
    const r = await fetch('/api/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ac.signal });
    const j = await r.json().catch(() => null);
    if (!j) throw new Error(`Checker unreachable (${r.status}). Try again.`);
    return j;
  } catch (e: any) {
    throw new Error(e?.name === 'AbortError' ? 'Checker took too long. Check your internet and try again.' : e?.message ?? 'Network error.');
  } finally { clearTimeout(t); }
}

export const getChallenge = () => call<Challenge>({ action: 'challenge' });
export type Pending = Session & { startedAt: number; startImage: string };
export const submitProof = (c: Challenge, taskId: string, kind: string, title: string, imageBase64: string, pending?: Pending, bottleMl?: number) =>
  call<Verdict>({ ...c, taskId, kind, title, imageBase64, bottleMl, session: pending && { data: pending.data, sig: pending.sig }, startImage: pending?.startImage });


// The server-signed start of a timed session, kept until the finish photo.
const k = (taskId: string) => `proof-session-${taskId}`;
// The start photo is kept too: the finish check compares both side by side.
export async function getPending(taskId: string): Promise<Pending | null> {
  try {
    const raw = await AsyncStorage.getItem(k(taskId));
    const p = raw ? JSON.parse(raw) : null;
    return p?.startImage ? { ...p, startedAt: JSON.parse(p.data).startedAt } : null; // older sessions had no photo: start over
  } catch { return null; } // unreadable session: start over rather than hang
}
export const setPending = (taskId: string, s: Session, startImage: string) => AsyncStorage.setItem(k(taskId), JSON.stringify({ ...s, startImage }));
export const clearPending = (taskId: string) => AsyncStorage.removeItem(k(taskId));
