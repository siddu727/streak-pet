import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { GameButton, ProgressBar } from '@/components/game-button';
import { Game, Spacing, Type } from '@/constants/theme';
import { useGame } from '@/lib/store';

// The 2-minute rule: starting is the hard part. Commit to just two minutes; most people keep going.
const SECS = 120;

export default function Start() {
  const { taskId } = useLocalSearchParams<{ taskId: string }>();
  const task = useGame().state?.tasks.find(t => t.id === taskId);
  const [startAt] = useState(() => Date.now());
  const [now, setNow] = useState(startAt);
  const left = Math.max(0, SECS - Math.floor((now - startAt) / 1000));

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (left === 0 && Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [left]);

  if (!task) return <View style={s.page} />;
  const prove = () => router.replace(task.kind === 'focus' ? `/focus/${task.id}` : `/verify/${task.id}`);

  return (
    <View style={[s.page, s.center]}>
      <Icon name={left ? 'run-fast' : 'party-popper'} size={64} color={left ? Game.blue : Game.green} />
      <Text style={Type.label}>{task.title}</Text>
      <Text style={[s.clock, { color: left ? Game.blue : Game.green }]}>
        {left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'You started!'}
      </Text>
      <View style={s.stretch}><ProgressBar value={1 - left / SECS} /></View>
      <Text style={[Type.body, { textAlign: 'center' }]}>
        {left ? 'Just two minutes. Do the tiniest first step: open the book, put on your shoes, open the doc.' : 'That was the hardest part. Keep the momentum going.'}
      </Text>
      {left ? <GameButton style={s.stretch} variant="secondary" title="I'm already rolling" onPress={prove} />
        : <>
          <GameButton style={s.stretch} title="Keep going · prove it after" onPress={prove} />
          <GameButton style={s.stretch} variant="secondary" title="Two more minutes" onPress={() => router.replace(`/start/${task.id}`)} />
        </>}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: Game.bg },
  center: { alignItems: 'center', justifyContent: 'center', gap: Spacing.three, padding: Spacing.four },
  stretch: { alignSelf: 'stretch' },
  clock: { fontSize: 56, fontWeight: '900', fontVariant: ['tabular-nums'] },
});
