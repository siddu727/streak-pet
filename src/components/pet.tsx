import { useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { cubicBezier, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { haptic } from '@/components/game-button';
import { Game } from '@/constants/theme';
import { Pet as PetT, petArtKey } from '@/lib/game';
import { PET_ART } from '@/lib/pet-art';

const breathe = { '0%': { transform: [{ translateY: 0 }, { scaleY: 1 }] }, '50%': { transform: [{ translateY: -6 }, { scaleY: 1.03 }] }, '100%': { transform: [{ translateY: 0 }, { scaleY: 1 }] } };
const shiver = { '0%': { transform: [{ translateX: 0 }] }, '25%': { transform: [{ translateX: -3 }] }, '75%': { transform: [{ translateX: 3 }] }, '100%': { transform: [{ translateX: 0 }] } };
const floatUp = { from: { opacity: 1, transform: [{ translateY: 0 }, { scale: 0.9 }] }, to: { opacity: 0, transform: [{ translateY: -90 }, { scale: 1.3 }] } };
const EASE_IN_OUT = cubicBezier(0.77, 0, 0.175, 1);
const LOVE = ['💖', '✨', '💛', '🫶'];

/** The pet breathes when happy, shivers when starving, and hops + throws a heart when you tap it. */
export function Pet({ pet, food = 1, size = 180 }: { pet: PetT; food?: number; size?: number }) {
  const reduced = useReducedMotion();
  const hop = useSharedValue(0);
  const [hearts, setHearts] = useState<{ id: number; x: number; e: string }[]>([]);
  const id = useRef(0);
  const hungry = pet.hungryDays > 0;
  const hopStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -hop.get() * 22 }, { scale: 1 + hop.get() * 0.08 }] }));

  // Level-up / species change: a little pop so the new form is noticed.
  const face = petArtKey(pet, food);
  const prev = useRef(face);
  useEffect(() => {
    if (prev.current !== face && !reduced) hop.set(withSequence(withTiming(1, { duration: 160 }), withSpring(0, { duration: 500, dampingRatio: 0.45 })));
    prev.current = face;
  }, [face]); // eslint-disable-line react-hooks/exhaustive-deps

  const pat = () => {
    if (pet.dead) return;
    haptic.press();
    if (!reduced) hop.set(withSequence(withTiming(1, { duration: 120 }), withSpring(0, { duration: 450, dampingRatio: 0.5 })));
    const h = { id: id.current++, x: (Math.random() - 0.5) * 80, e: LOVE[id.current % LOVE.length] };
    setHearts(hs => [...hs.slice(-5), h]);
    setTimeout(() => setHearts(hs => hs.filter(x => x.id !== h.id)), 900);
  };

  const idle = reduced || pet.dead ? null : hungry
    ? { animationName: shiver, animationDuration: 400, animationIterationCount: 'infinite' as const }
    : { animationName: breathe, animationDuration: 2600, animationIterationCount: 'infinite' as const, animationTimingFunction: EASE_IN_OUT };

  return (
    <Pressable onPress={pat} accessibilityRole="button" accessibilityLabel={pet.dead ? `${pet.name} has died` : `Pet ${pet.name}`} hitSlop={12}>
      <View style={s.stage}>
        <View style={[s.shadow, { width: size * 0.7 }, pet.dead && { opacity: 0.2 }]} />
        <Animated.View style={hopStyle}>
          <Animated.View style={idle ?? undefined}>
            <Image source={PET_ART[face]} style={{ width: size, height: size }} contentFit="contain" transition={200} accessibilityIgnoresInvertColors />
          </Animated.View>
        </Animated.View>
        {hearts.map(h => (
          <Animated.Text key={h.id} exiting={FadeOut.duration(100)} pointerEvents="none"
            style={[s.heart, { left: '50%', marginLeft: h.x - 14 }, !reduced && { animationName: floatUp, animationDuration: 900, animationTimingFunction: cubicBezier(0.23, 1, 0.32, 1), animationFillMode: 'forwards' }]}>
            {h.e}
          </Animated.Text>
        ))}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  stage: { alignItems: 'center', justifyContent: 'flex-end', paddingTop: 16 },
  shadow: { position: 'absolute', bottom: 2, height: 14, borderRadius: 999, backgroundColor: '#000', opacity: 0.35 },
  heart: { position: 'absolute', top: 30, fontSize: 28, color: Game.red },
});
