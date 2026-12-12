import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { cubicBezier, useReducedMotion, ZoomIn } from 'react-native-reanimated';
import { Game, Radius, Spacing, Type } from '@/constants/theme';
import { dayStreak, State, streakWeek, today } from '@/lib/game';

const pulse = { '0%': { transform: [{ scale: 1 }] }, '50%': { transform: [{ scale: 1.12 }] }, '100%': { transform: [{ scale: 1 }] } };
const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** The big flame: lit once today counts, grey and pulsing while the streak is at risk. */
export function StreakHero({ state, petName }: { state: State; petName: string }) {
  const reduced = useReducedMotion();
  const { streak, doneToday, atRisk } = dayStreak(state);
  const week = streakWeek(state);
  const d = today();
  const lit = doneToday;
  const color = lit ? Game.orange : atRisk ? Game.red : Game.muted;
  const line = lit ? `Extended! ${petName} is proud of you.` : atRisk ? `Do 1 task today or it resets to 0.` : 'Do any task to start your streak.';

  return (
    <View accessible accessibilityLabel={`${streak} day streak. ${line}`}
      style={[s.card, lit && { borderColor: Game.orange, backgroundColor: '#FF96001A' }, atRisk && { borderColor: Game.red }]}>
      <View style={s.top}>
        <Animated.View key={lit ? 'lit' : 'off'} entering={lit && !reduced ? ZoomIn.springify().dampingRatio(0.45).duration(500) : undefined}
          style={atRisk && !reduced ? { animationName: pulse, animationDuration: 1200, animationIterationCount: 'infinite', animationTimingFunction: cubicBezier(0.77, 0, 0.175, 1) } : undefined}>
          <Icon name={lit || atRisk ? 'fire' : 'fire-off'} size={64} color={color} />
        </Animated.View>
        <View style={{ flex: 1 }}>
          <Animated.Text key={streak} entering={reduced ? undefined : ZoomIn.duration(250)} style={[s.big, { color: lit ? Game.orange : Game.text }]}>{streak}</Animated.Text>
          <Text style={[Type.label, { color }]}>day streak</Text>
        </View>
      </View>
      <Text style={[Type.headline, { color: atRisk ? Game.red : lit ? Game.text : Game.muted }]}>{line}</Text>
      <View style={s.week}>
        {week.map(w => {
          const isToday = w.day === d;
          return (
            <View key={w.day} style={s.dayCol}>
              <Text style={[Type.caption, isToday && { color: Game.text }]}>{DOW[new Date(`${w.day}T12:00:00`).getDay()]}</Text>
              <View style={[s.dot, w.done && { backgroundColor: Game.orange, borderColor: Game.orangeDark }, isToday && !w.done && { borderColor: atRisk ? Game.red : Game.text, borderStyle: 'dashed' }]}>
                {w.done && <Icon name="fire" size={16} color="#fff" />}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { gap: Spacing.three, padding: Spacing.three, borderRadius: Radius.lg, borderCurve: 'continuous', borderWidth: 2, borderColor: Game.line, backgroundColor: Game.surface },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  big: { fontSize: 56, lineHeight: 60, fontWeight: '900', fontVariant: ['tabular-nums'], letterSpacing: -1 },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  dayCol: { alignItems: 'center', gap: Spacing.one },
  dot: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: Game.line, backgroundColor: Game.surfaceHi, alignItems: 'center', justifyContent: 'center' },
});
