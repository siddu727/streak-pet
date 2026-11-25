import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { advanceDays, State } from './game';

const KEY = 'streak-pet-v1';
// get() reads the latest state, so code that awaited (e.g. an AI check) doesn't save over newer changes.
type Ctx = { state: State | null; ready: boolean; set: (s: State) => void; get: () => State | null; reset: () => void };
const C = createContext<Ctx>(null!);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State | null>(null);
  const [ready, setReady] = useState(false);
  const ref = useRef<State | null>(null);

  const set = (s: State) => { ref.current = s; setState(s); AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {}); };
  const tick = () => { const s = ref.current; if (s) { const n = advanceDays(s); if (n !== s) set(n); } };

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then(raw => { if (raw) set(advanceDays(JSON.parse(raw))); })
      .catch(() => {}) // unreadable save: show onboarding instead of a blank app
      .finally(() => setReady(true));
    // Run the midnight tick on resume, and every minute while open (crossing midnight in the app).
    const sub = AppState.addEventListener('change', a => a === 'active' && tick());
    const iv = setInterval(tick, 60_000);
    return () => { sub.remove(); clearInterval(iv); };
  }, []);

  const reset = () => { ref.current = null; setState(null); AsyncStorage.removeItem(KEY); };
  return <C.Provider value={{ state, ready, set, get: () => ref.current, reset }}>{children}</C.Provider>;
}

export const useGame = () => useContext(C);
