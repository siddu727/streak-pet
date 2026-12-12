import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { GameButton, PressScale, ProgressBar } from '@/components/game-button';
import { Game, Radius, Spacing, Type } from '@/constants/theme';
import { addWater, BOTTLES, completeTask, fmtTime, HONEST, pick, Reward, SESSION_MIN, TaskKind, WAKE_TIMES, WATER_GOAL_ML, WHY, today, XP } from '@/lib/game';
import { useGame } from '@/lib/store';
import { Challenge, clearPending, getChallenge, getPending, Pending, setPending, submitProof, Verdict } from '@/lib/verify';

type Phase = 'loading' | 'bottle' | 'wakeTime' | 'waiting' | 'shoot' | 'judging' | 'result' | 'error';
const buzz = (t: Haptics.NotificationFeedbackType) => Platform.OS !== 'web' && Haptics.notificationAsync(t);

const DO_IT: Partial<Record<TaskKind, string>> = {
  water: 'Drink some, then snap the same bottle again.',
  read: 'Now read. Come back when the timer ends and show the same book, further in.',
  gym: 'Now train. Come back when the timer ends and snap the same gym again.',
};
const START_HINT: Partial<Record<TaskKind, string>> = {
  water: 'Start photo: a see-through bottle or glass, at least a quarter full.',
  read: 'Start photo: your open book with the page number visible.',
  gym: 'Start photo: you at the gym.',
};

export default function Verify() {
  const { taskId } = useLocalSearchParams<{ taskId: string }>();
  const { state, set, get } = useGame();
  const task = state?.tasks.find(t => t.id === taskId);
  const minutes = task ? SESSION_MIN[task.kind] ?? 0 : 0;
  const timed = !!task && task.kind in SESSION_MIN;
  const [perm, requestPerm] = useCameraPermissions();
  const cam = useRef<CameraView>(null);
  const busy = useRef(false); // one shutter press per challenge
  const [phase, setPhase] = useState<Phase>('loading');
  const [ch, setCh] = useState<Challenge | null>(null);
  const [left, setLeft] = useState(0);
  const [pending, setPend] = useState<Pending | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [reward, setReward] = useState<Reward | null>(null);
  const [err, setErr] = useState('');
  const [whyLine] = useState(() => pick(WHY[task?.kind ?? 'custom']));
  const [honestLine] = useState(() => pick(HONEST));
  const [water, setWater] = useState<{ ml: number; total: number } | null>(null);

  const waitLeft = pending && minutes > 0 ? Math.max(0, pending.startedAt + minutes * 60_000 - now) : 0;

  const shootNow = async () => {
    setPhase('loading'); setVerdict(null); setReward(null); setWater(null); busy.current = false;
    try {
      const c = await getChallenge();
      setCh(c); setLeft(Math.round(c.windowMs / 1000)); setPhase('shoot');
    } catch (e: any) { setErr(e.message); setPhase('error'); }
  };

  const start = async () => {
    const p = timed ? await getPending(taskId) : null;
    setPend(p); setNow(Date.now());
    if (p) setPhase('waiting');
    else if (task?.kind === 'water' && !task.bottleMl) setPhase('bottle');
    else if (task?.kind === 'wake' && !task.wakeBy) setPhase('wakeTime');
    else shootNow();
  };

  const restart = async () => { await clearPending(taskId); setPend(null); shootNow(); };

  useEffect(() => { if (perm?.granted) start(); }, [perm?.granted]);
  useEffect(() => {
    if (phase !== 'shoot') return;
    if (left <= 0) { setErr('Too slow. Grab a new challenge.'); setPhase('error'); return; }
    const t = setTimeout(() => setLeft(l => l - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, left]);
  useEffect(() => {
    if (phase !== 'waiting') return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [phase]);

  if (!task || !state || !perm) return <View style={s.page} />;
  if (!perm.granted) {
    return (
      <View style={[s.page, s.center]}>
        <Icon name="camera-outline" size={64} color={Game.blue} />
        <Text style={Type.hero}>Camera time</Text>
        <Text style={[Type.caption, { textAlign: 'center' }]}>Proof photos are taken live, right now. No gallery uploads, no old pics.</Text>
        <GameButton style={s.stretch} variant="blue" title="Allow camera" onPress={requestPerm} />
      </View>
    );
  }

  const shoot = async () => {
    if (busy.current || !ch) return;
    busy.current = true;
    try {
      const raw = await cam.current?.takePictureAsync({ skipProcessing: true });
      if (!raw?.uri) { busy.current = false; return; }
      setPhase('judging');
      // Shrink to ~1024px: smaller upload, and the start photo fits in phone storage.
      const img = await (await ImageManipulator.manipulate(raw.uri).resize({ width: 1024 }).renderAsync()).saveAsync({ base64: true, compress: 0.6, format: SaveFormat.JPEG });
      const pic = { base64: img.base64! };
      const v = await submitProof(ch, task.id, task.kind, task.title, pic.base64, pending ?? undefined, task.bottleMl);
      setVerdict(v);
      if (v.verdict === 'pass' && v.session) {
        // Start photo accepted: the clock starts now.
        await setPending(task.id, v.session, pic.base64);
        setPend({ ...v.session, startedAt: JSON.parse(v.session.data).startedAt, startImage: pic.base64 });
      } else if (v.verdict === 'pass') {
        if (task.kind === 'water' && typeof v.ml === 'number') {
          const w = addWater(get() ?? state, task.id, v.ml);
          set(w.state); setReward(w.reward); setWater({ ml: v.ml, total: w.total });
        } else {
          const r = completeTask(get() ?? state, task.id);
          if (r) { set(r.state); setReward(r.reward); }
        }
        if (pending) { await clearPending(task.id); setPend(null); }
      }
      buzz(v.verdict === 'pass' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
      setPhase('result');
    } catch (e: any) { setErr(e.message); setPhase('error'); }
  };

  // Trust by default: if the photo didn't pass (or the checker is down), you can still log it honestly for half XP.
  const logAnyway = () => {
    const r = completeTask(get() ?? state, task.id, undefined, true);
    if (r) set(r.state);
    buzz(Haptics.NotificationFeedbackType.Success);
    router.back();
  };
  const honorBtn = task.kind !== 'water' && task.lastDone !== today() &&
    <GameButton style={s.stretch} variant="secondary" title={`I did it · log anyway (+${Math.round(XP[task.kind] / 2)} XP)`} onPress={logAnyway} />;

  if (phase === 'shoot' && ch) {
    const urgent = left < 10;
    const hint = timed ? (pending ? 'Finish photo: same thing as your start photo.' : START_HINT[task.kind]) : null;
    return (
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <CameraView ref={cam} style={{ flex: 1 }} facing="back" />
        <View style={s.challenge}>
          <Text style={Type.label}>{task.title}</Text>
          <Text style={Type.title}>{ch.challenge}</Text>
          {hint && <Text style={Type.caption}>{hint}</Text>}
          <View style={[s.timer, urgent && { backgroundColor: Game.red }]}>
            <Icon name="timer-outline" size={16} color="#fff" />
            <Text style={[Type.headline, { color: '#fff' }]}>{left}s</Text>
          </View>
        </View>
        <View style={s.shutter}>
          <PressScale scale={0.85} haptics={false} onPressIn={() => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); }} onPress={shoot} accessibilityRole="button" accessibilityLabel="Take proof photo" style={s.shutterInner}>{null}</PressScale>
        </View>
      </View>
    );
  }

  const pass = verdict?.verdict === 'pass';
  const started = pass && !!verdict?.session;
  const tone = pass ? Game.green : verdict?.verdict === 'retry' ? Game.orange : Game.red;
  const mm = String(Math.floor(waitLeft / 60_000)).padStart(2, '0');
  const ss = String(Math.floor((waitLeft % 60_000) / 1000)).padStart(2, '0');

  return (
    <View style={[s.page, s.center]}>
      {(phase === 'loading' || phase === 'judging') && <>
        <ActivityIndicator size="large" color={Game.green} />
        <Text style={Type.caption}>{phase === 'judging' ? 'AI is judging your proof…' : 'Rolling your challenge…'}</Text>
      </>}
      {phase === 'bottle' && <>
        <Icon name="bottle-soda-classic-outline" size={64} color={Game.blue} />
        <Text style={Type.hero}>Your bottle size?</Text>
        <Text style={[Type.caption, { textAlign: 'center' }]}>Check the label. Used to turn &ldquo;how much went down&rdquo; into ml.</Text>
        <View style={s.chips}>
          {BOTTLES.map(ml => (
            <PressScale key={ml} accessibilityRole="button" style={s.chip}
              onPress={() => { const cur = get() ?? state; set({ ...cur, tasks: cur.tasks.map(t => (t.id === task.id ? { ...t, bottleMl: ml } : t)) }); shootNow(); }}>
              <Text style={Type.headline}>{ml >= 1000 ? `${ml / 1000} L` : `${ml} ml`}</Text>
            </PressScale>
          ))}
        </View>
      </>}
      {phase === 'wakeTime' && <>
        <Icon name="alarm" size={64} color={Game.orange} />
        <Text style={Type.hero}>Up by when?</Text>
        <Text style={[Type.caption, { textAlign: 'center' }]}>Pick a goal that fits your life. You get a reminder 30 min before, and proof counts in the 3 hours up to it.</Text>
        <View style={s.chips}>
          {WAKE_TIMES.map(m => (
            <PressScale key={m} accessibilityRole="button" style={s.chip}
              onPress={() => { const cur = get() ?? state; set({ ...cur, tasks: cur.tasks.map(t => (t.id === task.id ? { ...t, wakeBy: m } : t)) }); shootNow(); }}>
              <Text style={Type.headline}>{fmtTime(m)}</Text>
            </PressScale>
          ))}
        </View>
      </>}
      {phase === 'waiting' && pending && <>
        <Icon name={waitLeft ? 'progress-clock' : 'camera-iris'} size={64} color={waitLeft ? Game.blue : Game.green} />
        <Text style={Type.label}>{task.title}</Text>
        <Text style={[s.clock, { color: waitLeft ? Game.blue : Game.green }]}>{waitLeft ? `${mm}:${ss}` : 'Ready'}</Text>
        <View style={s.stretch}><ProgressBar value={minutes ? 1 - waitLeft / (minutes * 60_000) : 1} /></View>
        <Text style={[Type.caption, { textAlign: 'center' }]}>{waitLeft ? DO_IT[task.kind] : 'Take the finish photo of the same thing.'}</Text>
        {waitLeft
          ? <GameButton style={s.stretch} variant="secondary" title="I'll come back" onPress={() => router.back()} />
          : <GameButton style={s.stretch} title="Take finish photo" onPress={shootNow} />}
        <GameButton style={s.stretch} variant="secondary" title="Restart session" onPress={restart} />
        {task.kind === 'water' && <GameButton style={s.stretch} variant="secondary" title={`Bottle: ${task.bottleMl ?? 500} ml · change`}
          onPress={async () => { await clearPending(task.id); setPend(null); setPhase('bottle'); }} />}
      </>}
      {phase === 'error' && <>
        <Icon name="emoticon-dead-outline" size={64} color={Game.red} />
        <Text style={[Type.body, { textAlign: 'center' }]}>{err}</Text>
        <GameButton style={s.stretch} title="Try again" onPress={start} />
        {honorBtn}
        {task.kind === 'wake' && <GameButton style={s.stretch} variant="secondary" title={`Wake goal: ${task.wakeBy ? fmtTime(task.wakeBy) : 'none'} · change`} onPress={() => setPhase('wakeTime')} />}
      </>}
      {phase === 'result' && verdict && <>
        <Animated.View entering={ZoomIn.springify().dampingRatio(0.55).duration(450)} style={[s.badge, { backgroundColor: tone + '26' }]}>
          <Icon name={started ? 'play' : pass ? 'check-bold' : verdict.verdict === 'retry' ? 'help' : 'close-thick'} size={56} color={tone} />
        </Animated.View>
        <Text style={[Type.hero, { color: tone }]}>{started ? 'Clock started' : pass ? 'Verified!' : verdict.verdict === 'retry' ? 'Almost…' : 'Nice try'}</Text>
        {!!verdict.hype && <Text style={[Type.title, { textAlign: 'center' }]}>{verdict.hype}</Text>}
        <Text style={[Type.body, { textAlign: 'center', fontStyle: 'italic' }]}>{pass ? whyLine : honestLine}</Text>
        <Text style={[Type.caption, { textAlign: 'center' }]}>{started ? `${DO_IT[task.kind]}${minutes ? ` (${minutes} min)` : ''}` : verdict.reason}</Text>
        {water && <>
          <Text style={[Type.hero, { color: Game.blue }]}>+{water.ml} ml</Text>
          <View style={s.stretch}><ProgressBar value={Math.min(1, water.total / WATER_GOAL_ML)} color={Game.blue} /></View>
          <Text style={Type.caption}>{water.total >= WATER_GOAL_ML ? `${water.total} ml today. Litre smashed.` : `${water.total} / ${WATER_GOAL_ML} ml today. ${WATER_GOAL_ML - water.total} ml to go.`}</Text>
        </>}
        {reward && (
          <View style={s.rewards}>
            <Animated.View entering={FadeInDown.delay(150).duration(250)} style={s.rewardPill}><Icon name="lightning-bolt" size={18} color={Game.gold} /><Text style={Type.headline}>+{reward.xp} XP</Text></Animated.View>
            {!!reward.food && <Animated.View entering={FadeInDown.delay(250).duration(250)} style={s.rewardPill}><Icon name="food-drumstick" size={18} color={Game.orange} /><Text style={Type.headline}>+{reward.food}</Text></Animated.View>}
          </View>
        )}
        {reward?.milestone && <Animated.Text entering={ZoomIn.delay(350).duration(300)} style={[Type.title, { color: Game.orange }]}>🔥 {reward.milestone}-day streak unlocked</Animated.Text>}
        {pass && !started && !reward && !(water && water.total < WATER_GOAL_ML) && <Text style={Type.caption}>Already done today, so no extra XP. Practice run counted.</Text>}
        {reward?.levelUp && <Animated.Text entering={ZoomIn.delay(450).duration(300)} style={[Type.title, { color: Game.gold }]}>⭐ Your pet leveled up</Animated.Text>}
        {started ? <GameButton style={s.stretch} title="Got it" onPress={() => { setNow(Date.now()); setPhase('waiting'); }} />
          : pass ? <GameButton style={s.stretch} title="Continue" onPress={() => router.back()} />
          : <GameButton style={s.stretch} variant="blue" title="Try again" onPress={shootNow} />}
        {!pass && honorBtn}
        {!pass && pending && <GameButton style={s.stretch} variant="secondary" title="Restart session" onPress={restart} />}
      </>}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: Game.bg },
  center: { alignItems: 'center', justifyContent: 'center', gap: Spacing.three, padding: Spacing.four },
  stretch: { alignSelf: 'stretch' },
  clock: { fontSize: 64, fontWeight: '900', fontVariant: ['tabular-nums'] },
  challenge: { position: 'absolute', top: Spacing.five, left: Spacing.three, right: Spacing.three, gap: Spacing.two, padding: Spacing.three, borderRadius: Radius.lg, borderCurve: 'continuous', backgroundColor: 'rgba(16,19,24,0.85)' },
  timer: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, alignSelf: 'flex-start', backgroundColor: Game.surfaceHi, borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 4 },
  shutter: { position: 'absolute', bottom: Spacing.six, alignSelf: 'center', width: 84, height: 84, borderRadius: 42, borderWidth: 5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#fff' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, justifyContent: 'center' },
  chip: { borderRadius: Radius.full, borderWidth: 2, borderColor: Game.line, backgroundColor: Game.surface, paddingVertical: Spacing.two, paddingHorizontal: Spacing.three },
  badge: { width: 112, height: 112, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  rewards: { flexDirection: 'row', gap: Spacing.two },
  rewardPill: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, backgroundColor: Game.surface, borderRadius: Radius.full, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 2, borderColor: Game.line },
});
