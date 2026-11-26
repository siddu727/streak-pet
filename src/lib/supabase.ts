import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import type { State } from './game';

// Public values (safe in the app: Row Level Security protects the data). Unset = app works offline only.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const supabase = url && key
  ? createClient(url, key, {
    auth: { storage: Platform.OS === 'web' && typeof window === 'undefined' ? undefined : AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  })
  : null;

export async function pullSave(): Promise<{ state: State; at: number } | null> {
  if (!supabase) return null;
  const { data } = await supabase.from('saves').select('state, updated_at').maybeSingle();
  return data ? { state: data.state as State, at: Date.parse(data.updated_at) } : null;
}

export async function pushSave(s: State) {
  const uid = (await supabase?.auth.getSession())?.data.session?.user.id;
  if (!supabase || !uid) return;
  await supabase.from('saves').upsert({ user_id: uid, state: s, updated_at: new Date(s.savedAt ?? Date.now()).toISOString() });
}
