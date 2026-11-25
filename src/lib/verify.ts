import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';

export type Challenge = { challenge: string; issuedAt: number; token: string; windowMs: number };
export type Session = { data: string; sig: string };
export type Verdict = { verdict: 'pass' | 'fail' | 'retry'; reason: string; hype: string; session?: Session; ml?: number };

// Expo Router resolves the relative URL to the dev server on native too.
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
export type Loc = { lat: number; lon: number; acc: number | null; mocked?: boolean };
export const submitProof = (c: Challenge, taskId: string, kind: string, title: string, imageBase64: string, pending?: Pending, bottleMl?: number, loc?: Loc | null) =>
  call<Verdict>({ ...c, taskId, kind, title, imageBase64, bottleMl, loc, session: pending && { data: pending.data, sig: pending.sig }, startImage: pending?.startImage });

// Gym only: where the photo was taken. null = permission denied or no fix.
export async function getLoc(): Promise<Loc | null> {
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return null;
    const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    return { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, mocked: p.mocked };
  } catch { return null; }
}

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
