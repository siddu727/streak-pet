import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { advanceDays, State } from './game';
import { pullSave, pushSave, supabase } from './supabase';

const KEY = 'streak-pet-v1';
// get() reads the latest state, so code that awaited (e.g. an AI check) doesn't save over newer changes.
type Ctx = { state: State | null; ready: boolean; set: (s: State) => void; get: () => State | null; reset: () => void; session: Session | null };
const C = createContext<Ctx>(null!);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State | null>(null);
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const ref = useRef<State | null>(null);
  const loaded = useRef<Promise<void>>(Promise.resolve());
  const pushT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = (s: State) => { ref.current = s; setState(s); AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {}); };
  const set = (s: State) => {
    const n = { ...s, savedAt: Date.now() };
    show(n);
    clearTimeout(pushT.current);
    pushT.current = setTimeout(() => pushSave(n).catch(() => {}), 2000); // batch quick changes into one upload
  };
  const tick = () => { const s = ref.current; if (s) { const n = advanceDays(s); if (n !== s) set(n); } };

  // Signed in: newest save wins, phone or cloud. A phone with no save always takes the cloud one.
  const sync = async () => {
    await loaded.current; // compare against the phone's save, not an empty one
    const cloud = await pullSave().catch(() => null);
    const local = ref.current;
    if (cloud && (!local || cloud.at > (local.savedAt ?? 0))) show(advanceDays(cloud.state));
    else if (local) pushSave(local).catch(() => {});
  };

  useEffect(() => {
    loaded.current = AsyncStorage.getItem(KEY)
      .then(raw => { if (raw) show(advanceDays(JSON.parse(raw))); })
      .catch(() => {}) // unreadable save: show onboarding instead of a blank app
      .finally(() => setReady(true));
    // Run the midnight tick on resume, and every minute while open (crossing midnight in the app).
    const sub = AppState.addEventListener('change', a => a === 'active' && tick());
    const iv = setInterval(tick, 60_000);
    const auth = supabase?.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (s && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) setTimeout(sync, 0); // not inside the auth callback
    });
    return () => { sub.remove(); clearInterval(iv); auth?.data.subscription.unsubscribe(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const reset = () => { ref.current = null; setState(null); AsyncStorage.removeItem(KEY); };
  return <C.Provider value={{ state, ready, set, get: () => ref.current, reset, session }}>{children}</C.Provider>;
}

export const useGame = () => useContext(C);
