import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { GameButton } from '@/components/game-button';
import { Game, Radius, Spacing, Type } from '@/constants/theme';
import { buySpecies, SPECIES } from '@/lib/game';
import { useGame } from '@/lib/store';

export default function Store() {
  const { state, set } = useGame();
  if (!state) return null;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: Game.bg }} contentContainerStyle={{ padding: Spacing.three, gap: Spacing.three }}>
      <View style={s.balance}>
        <Icon name="lightning-bolt" size={28} color={Game.gold} />
        <Text style={[Type.hero, { color: Game.gold }]}>{state.xp}</Text>
        <Text style={Type.caption}>XP to spend · food can&apos;t be bought</Text>
      </View>
      <View style={s.grid}>
        {SPECIES.map(sp => {
          const owned = state.ownedSpecies.includes(sp.id);
          const active = state.pet.species === sp.id;
          return (
            <View key={sp.id} style={[s.tile, active && { borderColor: Game.green }]}>
              <Text style={{ fontSize: 56 }}>{owned ? sp.emoji[2] : sp.emoji[0]}</Text>
              <Text style={Type.headline}>{sp.name}</Text>
              {active ? <Text style={[Type.label, { color: Game.green, paddingVertical: 14 }]}>Active</Text>
                : owned ? <GameButton style={s.btn} variant="secondary" title="Use" disabled={state.pet.dead}
                  onPress={() => set({ ...state, pet: { ...state.pet, species: sp.id } })} />
                : <GameButton style={s.btn} variant="blue" title={sp.price ? `${sp.price} XP` : 'Free'} disabled={state.xp < sp.price}
                  onPress={() => { const n = buySpecies(state, sp.id); if (n) set(n); }} />}
            </View>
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
