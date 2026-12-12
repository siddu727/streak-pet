import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { GameButton, ProgressBar } from '@/components/game-button';
import { Game, Spacing, Type } from '@/constants/theme';
import { completeTask, FOCUS_MINUTES, Reward } from '@/lib/game';
import { useGame } from '@/lib/store';

type Phase = 'ready' | 'running' | 'failed' | 'done';
const TOTAL = FOCUS_MINUTES * 60_000;

// Focus = keep this screen open. Leaving the app (home, other apps) fails the session.
export default function Focus() {
  const { taskId } = useLocalSearchParams<{ taskId: string }>();
  const { state, set } = useGame();
  const task = state?.tasks.find(t => t.id === taskId);
  const [phase, setPhase] = useState<Phase>('ready');
  const [startAt, setStartAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [reward, setReward] = useState<Reward | null>(null);
  useKeepAwake(); // auto-lock would background the app and fail the session
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    const sub = AppState.addEventListener('change', s => {
      if (s === 'background' && phaseRef.current === 'running') setPhase('failed');
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (phase !== 'running') return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const left = Math.max(0, TOTAL - (now - startAt));
  useEffect(() => {
    if (phase !== 'running' || left > 0 || !state || !task) return;
    const r = completeTask(state, task.id);
    if (r) { set(r.state); setReward(r.reward); }
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setPhase('done');
  }, [left, phase]);

  if (!task || !state) return <View style={s.page} />;
  const mm = String(Math.floor(left / 60_000)).padStart(2, '0');
  const ss = String(Math.floor((left % 60_000) / 1000)).padStart(2, '0');

  return (
    <View style={[s.page, s.center]}>
      {phase === 'ready' && <>
        <Icon name="timer-sand" size={64} color={Game.blue} />
        <Text style={Type.hero}>{FOCUS_MINUTES} min lock-in</Text>
        <Text style={[Type.caption, { textAlign: 'center' }]}>Keep this screen open. Leave the app and the session fails. Phone face down, the screen stays on.</Text>
        <GameButton style={s.stretch} variant="blue" title="Start focus" onPress={() => { setStartAt(Date.now()); setNow(Date.now()); setPhase('running'); }} />
      </>}
      {phase === 'running' && <>
        <Text style={Type.label}>{task.title}</Text>
        <Text style={[s.clock, { color: Game.blue }]}>{mm}:{ss}</Text>
        <ProgressBar value={1 - left / TOTAL} />
        <Text style={Type.caption}>Don&apos;t you dare open Instagram.</Text>
        <GameButton style={s.stretch} variant="danger" title="Give up" onPress={() => setPhase('failed')} />
      </>}
      {phase === 'failed' && <>
        <Icon name="emoticon-sad-outline" size={64} color={Game.red} />
        <Text style={[Type.hero, { color: Game.red }]}>Session lost</Text>
        <Text style={[Type.caption, { textAlign: 'center' }]}>You left the app. Your pet saw that.</Text>
        <GameButton style={s.stretch} title="Try again" onPress={() => setPhase('ready')} />
        <GameButton style={s.stretch} variant="secondary" title="Back" onPress={() => router.back()} />
      </>}
      {phase === 'done' && <>
        <Animated.View entering={ZoomIn.springify().dampingRatio(0.55).duration(450)}><Icon name="check-decagram" size={72} color={Game.green} /></Animated.View>
        <Text style={[Type.hero, { color: Game.green }]}>Locked in.</Text>
        {reward && <Animated.Text entering={FadeInDown.delay(150).duration(250)} style={[Type.title, { color: Game.gold }]}>+{reward.xp} XP{reward.food ? ` · +${reward.food} food` : ''}</Animated.Text>}
        {reward?.milestone && <Animated.Text entering={ZoomIn.delay(300).duration(300)} style={[Type.title, { color: Game.orange }]}>🔥 {reward.milestone}-day streak unlocked</Animated.Text>}
        {reward?.levelUp && <Animated.Text entering={ZoomIn.delay(400).duration(300)} style={[Type.title, { color: Game.gold }]}>⭐ Your pet leveled up</Animated.Text>}
        <GameButton style={s.stretch} title="Continue" onPress={() => router.back()} />
      </>}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: Game.bg },
  center: { alignItems: 'center', justifyContent: 'center', gap: Spacing.three, padding: Spacing.four },
  stretch: { alignSelf: 'stretch' },
  clock: { fontSize: 72, fontWeight: '900', fontVariant: ['tabular-nums'] },
});
