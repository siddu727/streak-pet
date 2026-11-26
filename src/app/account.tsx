import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { GameButton } from '@/components/game-button';
import { Game, Radius, Spacing, Type } from '@/constants/theme';
import { useGame } from '@/lib/store';
import { supabase } from '@/lib/supabase';

// Email + 6-digit code: no password to forget or leak.
export default function Account() {
  const { session } = useGame();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const run = async (f: () => Promise<{ error: { message: string } | null }>, ok?: () => void) => {
    setBusy(true); setMsg('');
    try { const { error } = await f(); if (error) setMsg(error.message); else ok?.(); }
    catch (e: any) { setMsg(e?.message ?? 'Network error.'); }
    finally { setBusy(false); }
  };

  if (!supabase) {
    return <View style={[s.page, s.center]}><Text style={[Type.body, { textAlign: 'center' }]}>Cloud save isn&apos;t set up in this build yet. Your progress is saved on this phone.</Text></View>;
  }

  if (session) {
    return (
      <View style={[s.page, s.center]}>
        <Icon name="cloud-check" size={64} color={Game.green} />
        <Text style={Type.hero}>Backed up</Text>
        <Text style={[Type.caption, { textAlign: 'center' }]}>Signed in as {session.user.email}. Your pet and streaks sync to the cloud, so a new phone picks up where you left off.</Text>
        <GameButton style={s.stretch} variant="secondary" title="Sign out" loading={busy} onPress={() => run(() => supabase!.auth.signOut())} />
      </View>
    );
  }

  return (
    <View style={[s.page, s.center]}>
      <Icon name="cloud-upload-outline" size={64} color={Game.blue} />
      <Text style={Type.hero}>Save your progress</Text>
      <Text style={[Type.caption, { textAlign: 'center' }]}>Lose your phone, keep your streak. We email you a 6-digit code, no password needed.</Text>
      {!sent ? <>
        <TextInput style={s.input} placeholder="you@email.com" placeholderTextColor={Game.muted} value={email} onChangeText={setEmail}
          autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" />
        <GameButton style={s.stretch} variant="blue" title="Send code" loading={busy} disabled={!/^\S+@\S+\.\S+$/.test(email)}
          onPress={() => run(() => supabase!.auth.signInWithOtp({ email: email.trim() }), () => setSent(true))} />
      </> : <>
        <TextInput style={[s.input, { letterSpacing: 8, textAlign: 'center' }]} placeholder="123456" placeholderTextColor={Game.muted} value={code}
          onChangeText={t => setCode(t.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={6} autoComplete="one-time-code" textContentType="oneTimeCode" />
        <GameButton style={s.stretch} title="Verify" loading={busy} disabled={code.length !== 6}
          onPress={() => run(() => supabase!.auth.verifyOtp({ email: email.trim(), token: code, type: 'email' }))} />
        <GameButton style={s.stretch} variant="secondary" title="Use a different email" onPress={() => { setSent(false); setCode(''); }} />
      </>}
      {!!msg && <Text style={[Type.caption, { color: Game.red, textAlign: 'center' }]}>{msg}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: Game.bg },
  center: { alignItems: 'center', justifyContent: 'center', gap: Spacing.three, padding: Spacing.four },
  stretch: { alignSelf: 'stretch' },
  input: { alignSelf: 'stretch', backgroundColor: Game.surface, borderRadius: Radius.md, borderWidth: 2, borderColor: Game.line, color: Game.text, fontSize: 17, padding: Spacing.three },
});
