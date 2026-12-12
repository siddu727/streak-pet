import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { GameButton } from '@/components/game-button';
import { Game, Radius, Spacing, Type } from '@/constants/theme';
import { Image } from 'expo-image';
import { buySpecies, SPECIES } from '@/lib/game';
import { PET_ART } from '@/lib/pet-art';
import { useGame } from '@/lib/store';

export default function Store() {
  const { state, set } = useGame();
  if (!state) return null;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: Game.bg }} contentContainerStyle={{ padding: Spacing.three, gap: Spacing.three }}>
      <View style={s.balance}>
        <Icon name="lightning-bolt" size={28} color={Game.gold} />
        <Animated.Text key={state.xp} entering={ZoomIn.duration(220)} style={[Type.hero, { color: Game.gold }]}>{state.xp}</Animated.Text>
        <Text style={Type.caption}>XP to spend · food can&apos;t be bought</Text>
      </View>
      <View style={s.grid}>
        {SPECIES.map((sp, i) => {
          const owned = state.ownedSpecies.includes(sp.id);
          const active = state.pet.species === sp.id;
          return (
            <Animated.View key={sp.id} entering={FadeInDown.delay(i * 50).duration(250)} style={[s.tile, active && { borderColor: Game.green }, { transitionProperty: 'borderColor', transitionDuration: 200 }]}>
              <Animated.View key={owned ? 'own' : 'egg'} entering={owned ? ZoomIn.springify().dampingRatio(0.5).duration(450) : undefined}>
                <Image source={PET_ART[owned ? `${sp.id}-adult-happy` : `${sp.id}-egg`]} style={{ width: 110, height: 110, opacity: owned ? 1 : 0.75 }} contentFit="contain" />
              </Animated.View>
              <Text style={Type.headline}>{sp.name}</Text>
              {active ? <Text style={[Type.label, { color: Game.green, paddingVertical: 14 }]}>Active</Text>
                : owned ? <GameButton style={s.btn} variant="secondary" title="Use" disabled={state.pet.dead}
                  onPress={() => set({ ...state, pet: { ...state.pet, species: sp.id } })} />
                : <GameButton style={s.btn} variant="blue" title={sp.price ? `${sp.price} XP` : 'Free'} disabled={state.xp < sp.price}
                  onPress={() => { const n = buySpecies(state, sp.id); if (n) set(n); }} />}
            </Animated.View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  balance: { alignItems: 'center', gap: Spacing.one, paddingVertical: Spacing.three },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  tile: { flexBasis: '46%', flexGrow: 1, alignItems: 'center', gap: Spacing.two, padding: Spacing.three, borderRadius: Radius.md, borderCurve: 'continuous', borderWidth: 2, borderColor: Game.line, backgroundColor: Game.surface },
  btn: { alignSelf: 'stretch' },
});
