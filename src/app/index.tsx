import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { GameButton, ProgressBar } from '@/components/game-button';
import { Game, Radius, Spacing, Type } from '@/constants/theme';
import { addTask, FOCUS_MINUTES, newGame, removeTask, petFace, WATER_GOAL_ML, waterToday, REVIVE_COST, revive, SPECIES, TaskKind, today, XP, XP_PER_LEVEL } from '@/lib/game';
import { useGame } from '@/lib/store';
import { scheduleDailyReminder } from '@/lib/reminders';

export const KIND_META: Record<TaskKind, { icon: keyof typeof Icon.glyphMap; color: string; label: string }> = {
  focus: { icon: 'laptop', color: Game.blue, label: 'Focus' },
  gym: { icon: 'dumbbell', color: Game.red, label: 'Gym' },
  wake: { icon: 'weather-sunset-up', color: Game.orange, label: 'Wake up' },
  read: { icon: 'book-open-variant', color: Game.purple, label: 'Read' },
  water: { icon: 'cup-water', color: Game.blue, label: 'Water' },
  custom: { icon: 'star-four-points', color: Game.gold, label: 'Custom' },
};

const tap = () => Platform.OS !== 'web' && Haptics.selectionAsync();

function Stat({ icon, color, value }: { icon: keyof typeof Icon.glyphMap; color: string; value: number | string }) {
  return (
    <View style={s.stat}>
      <Icon name={icon} size={20} color={color} />
      <Text style={[Type.headline, { color }]}>{value}</Text>
    </View>
  );
}

function Onboarding() {
  const { set } = useGame();
  const [name, setName] = useState('');
  const [pick, setPick] = useState('blob');
  const starters = SPECIES.filter(x => x.price === 0);
  return (
    <View style={[s.page, { justifyContent: 'center', gap: Spacing.four, padding: Spacing.four }]}>
      <View style={{ gap: Spacing.two }}>
        <Text style={Type.hero}>Pick your egg</Text>
        <Text style={Type.caption}>Feed it by doing your tasks. Starve it and it dies. No pressure.</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: Spacing.two }}>
        {starters.map(sp => (
          <Pressable key={sp.id} onPress={() => setPick(sp.id)} accessibilityRole="radio" accessibilityState={{ selected: pick === sp.id }}
            style={[s.egg, pick === sp.id && { borderColor: Game.blue, backgroundColor: '#1CB0F61A' }]}>
            <Text style={{ fontSize: 44 }}>{sp.emoji[1]}</Text>
            <Text style={Type.headline}>{sp.name}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput style={s.input} placeholder="Name your pet" placeholderTextColor={Game.muted} value={name} onChangeText={setName} maxLength={16} />
      <GameButton title="Hatch it" onPress={() => set(newGame(pick, name.trim() || SPECIES.find(x => x.id === pick)!.name))} />
    </View>
  );
}

export default function Home() {
  const { state, ready, set, session } = useGame();
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newKind, setNewKind] = useState<TaskKind>('read');
  const allDone = !!state && state.tasks.every(t => t.lastDone === today());
  const wakeKey = state?.tasks.map(t => t.wakeBy ?? '').join(',');
  useEffect(() => {
    if (state) scheduleDailyReminder(state.pet.name, allDone, state.tasks.flatMap(t => (t.wakeBy ? [t.wakeBy] : [])));
  }, [state?.pet.name, allDone, wakeKey]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) return <View style={s.page} />;
  if (!state) return <Onboarding />;

  const { pet } = state;
  const d = today();
  const doneCount = state.tasks.filter(t => t.lastDone === d).length;
  const mood = pet.dead ? 'Rest in pixels' : pet.hungryDays > 0 ? 'Starving. Do a task.' : state.food === 0 ? 'Last meal is tonight' : doneCount === state.tasks.length ? 'Fed and thriving' : 'Vibing';
  const moodColor = pet.dead || pet.hungryDays > 0 ? Game.red : state.food === 0 ? Game.orange : Game.green;
  const bestStreak = Math.max(0, ...state.tasks.map(t => t.streak));

  return (
    <ScrollView style={s.page} contentContainerStyle={{ padding: Spacing.three, gap: Spacing.four, paddingBottom: Spacing.six }}>
      <Stack.Screen options={{
        headerRight: () => (
          <View style={{ flexDirection: 'row', gap: Spacing.three }}>
            <Pressable onPress={() => router.push('/account')} accessibilityLabel="Account and cloud save" hitSlop={12}>
              <Icon name={session ? 'cloud-check-outline' : 'cloud-off-outline'} size={26} color={session ? Game.green : Game.muted} />
            </Pressable>
            <Pressable onPress={() => router.push('/store')} accessibilityLabel="Store" hitSlop={12}>
              <Icon name="storefront-outline" size={26} color={Game.text} />
            </Pressable>
          </View>
        ),
      }} />

      <View style={s.statRow}>
        <Stat icon="food-drumstick" color={Game.orange} value={state.food} />
        <Stat icon="fire" color={Game.orange} value={bestStreak} />
        <Stat icon="lightning-bolt" color={Game.gold} value={state.xp} />
      </View>

      <View style={s.room}>
        <View style={s.levelBadge}><Text style={[Type.label, { color: Game.bg }]}>Lv {pet.level}</Text></View>
        <Text style={{ fontSize: 112, lineHeight: 130 }}>{petFace(pet)}</Text>
        <Text style={Type.hero}>{pet.name}</Text>
        <Text style={[Type.headline, { color: moodColor }]}>{mood}</Text>
        <View style={{ alignSelf: 'stretch', gap: Spacing.one, marginTop: Spacing.two }}>
          <ProgressBar value={(pet.petXp % XP_PER_LEVEL) / XP_PER_LEVEL} />
          <Text style={Type.caption}>{XP_PER_LEVEL - (pet.petXp % XP_PER_LEVEL)} XP to next level</Text>
        </View>
        {pet.dead && <GameButton style={{ alignSelf: 'stretch' }} variant="danger" title={state.xp >= REVIVE_COST ? `Revive · ${REVIVE_COST} XP` : 'Revive free · streaks reset'}
          onPress={() => { const n = revive(state); if (n) set(n); }} />}
      </View>

      <View style={{ gap: Spacing.two }}>
        <View style={s.sectionHead}>
          <Text style={Type.label}>Today · {doneCount}/{state.tasks.length}</Text>
          <Text style={Type.caption}>Finish all for food · hold to delete</Text>
        </View>
        <View style={s.group}>
          {state.tasks.map((t, i) => {
            const done = t.lastDone === d;
            const m = KIND_META[t.kind];
            return (
              <Pressable key={t.id} disabled={pet.dead} onPress={() => { tap(); router.push(t.kind === 'focus' ? `/focus/${t.id}` : `/verify/${t.id}`); }}
                onLongPress={() => Alert.alert('Delete task?', `"${t.title}" and its ${t.streak}-day streak will be gone.`, [
                  { text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => set(removeTask(state, t.id)) }])}
                accessibilityRole="button" accessibilityLabel={`${t.title}, ${done ? 'done today, tap to redo' : t.kind === 'focus' ? 'start focus timer' : 'take proof photo'}`}
                style={({ pressed }) => [s.row, i > 0 && s.hairline, pressed && { backgroundColor: Game.surfaceHi, transform: [{ scale: 0.98 }] }]}>
                <View style={[s.iconDot, { backgroundColor: m.color + '26' }]}>
                  <Icon name={m.icon} size={22} color={m.color} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[Type.headline, done && { color: Game.muted, textDecorationLine: 'line-through' }]}>{t.title}</Text>
                  <Text style={Type.caption}>
                    <Text style={{ color: t.streak ? Game.orange : Game.muted }}>{t.streak} day streak</Text> · +{XP[t.kind]} XP{t.kind === 'focus' ? ` · ${FOCUS_MINUTES} min timer` : ''}
                  </Text>
                  {t.kind === 'water' && <>
                    <ProgressBar value={Math.min(1, waterToday(state) / WATER_GOAL_ML)} color={Game.blue} />
                    <Text style={Type.caption}>{waterToday(state)} / {WATER_GOAL_ML} ml today</Text>
                  </>}
                </View>
                {!done && (
                  <Pressable onPress={() => { tap(); router.push(`/start/${t.id}`); }} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Start ${t.title} with a 2 minute warm-up`}
                    style={({ pressed }) => [s.twoMin, pressed && { transform: [{ scale: 0.92 }], opacity: 0.8 }]}>
                    <Text style={[Type.label, { color: Game.blue }]}>2 min</Text>
                  </Pressable>
                )}
                <Icon name={done ? 'check-circle' : t.kind === 'focus' ? 'timer-outline' : 'camera'} size={26} color={done ? Game.green : Game.muted} />
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: Spacing.two }}>
        <Text style={Type.label}>Bonus food</Text>
        <ProgressBar value={(state.totalVerified % 15) / 15} color={Game.orange} />
        <Text style={Type.caption}>{15 - (state.totalVerified % 15)} more verified tasks for a free meal</Text>
      </View>

      {adding ? (
        <View style={{ gap: Spacing.two }}>
          <Text style={Type.label}>New task</Text>
          <TextInput autoFocus style={s.input} placeholder="e.g. Read 20 pages" placeholderTextColor={Game.muted} value={newTitle} onChangeText={setNewTitle} maxLength={40} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
            {(Object.keys(KIND_META) as TaskKind[]).map(k => (
              <Pressable key={k} onPress={() => setNewKind(k)} accessibilityRole="radio" accessibilityState={{ selected: newKind === k }}
                style={[s.chip, newKind === k && { backgroundColor: KIND_META[k].color + '33', borderColor: KIND_META[k].color }]}>
                <Icon name={KIND_META[k].icon} size={16} color={KIND_META[k].color} />
                <Text style={Type.body}>{KIND_META[k].label}</Text>
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: Spacing.two }}>
            <GameButton style={{ flex: 1 }} variant="secondary" title="Cancel" onPress={() => setAdding(false)} />
            <GameButton style={{ flex: 1 }} title="Add" disabled={!newTitle.trim()}
              onPress={() => { set(addTask(state, newKind, newTitle.trim())); setNewTitle(''); setAdding(false); }} />
          </View>
        </View>
      ) : (
        <GameButton variant="secondary" title="+ New task" onPress={() => setAdding(true)} />
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  twoMin: { borderWidth: 2, borderColor: Game.blue, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  page: { flex: 1, backgroundColor: Game.bg },
  statRow: { flexDirection: 'row', justifyContent: 'space-around' },
  stat: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  room: { alignItems: 'center', gap: Spacing.one, padding: Spacing.four, borderRadius: Radius.lg, borderCurve: 'continuous', backgroundColor: Game.surface, borderWidth: 2, borderColor: Game.line },
  levelBadge: { position: 'absolute', top: Spacing.three, right: Spacing.three, backgroundColor: Game.gold, borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 4 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  group: { borderRadius: Radius.md, borderCurve: 'continuous', backgroundColor: Game.surface, borderWidth: 2, borderColor: Game.line, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three, minHeight: 72 },
  hairline: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Game.line },
  iconDot: { width: 44, height: 44, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  egg: { flex: 1, alignItems: 'center', gap: Spacing.one, paddingVertical: Spacing.three, borderRadius: Radius.md, borderCurve: 'continuous', borderWidth: 2, borderColor: Game.line, backgroundColor: Game.surface },
  input: { backgroundColor: Game.surface, color: Game.text, borderRadius: Radius.md, borderWidth: 2, borderColor: Game.line, padding: Spacing.three, fontSize: 16 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: Radius.full, borderWidth: 2, borderColor: Game.line, paddingVertical: Spacing.two, paddingHorizontal: 14 },
});
