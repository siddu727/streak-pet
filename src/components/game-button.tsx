import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, PressableProps, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Animated, { cubicBezier, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Game, Radius, Spacing, Type } from '@/constants/theme';

export const CSS_EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const native = Platform.OS !== 'web';
export const haptic = {
  tap: () => native && Haptics.selectionAsync(),
  press: () => native && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  heavy: () => native && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  success: () => native && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
};

/** 0 → 1 while a finger is down, on the UI thread (no re-render per press). */
function usePress() {
  const p = useSharedValue(0);
  return { p, in: () => p.set(withTiming(1, { duration: 100, easing: EASE_OUT })), out: () => p.set(withTiming(0, { duration: 150, easing: EASE_OUT })) };
}

/** Any tappable thing that should feel physical: shrinks to `scale` on press-in, springs back on release. */
export function PressScale({ children, style, scale = 0.96, onPressIn, onPressOut, haptics = true, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; scale?: number; haptics?: boolean; children: ReactNode }) {
  const reduced = useReducedMotion();
  const { p, in: down, out: up } = usePress();
  // Sizing props must sit on the Pressable (the flex child); everything visual scales inside it.
  const { flex, flexGrow, flexShrink, flexBasis, alignSelf, width, ...inner } = StyleSheet.flatten(style) ?? {};
  const a = useAnimatedStyle(() => ({ transform: [{ scale: reduced ? 1 : 1 - (1 - scale) * p.get() }], opacity: reduced ? 1 - 0.25 * p.get() : 1 }));
  return (
    <Pressable {...rest} pressRetentionOffset={20} style={{ flex, flexGrow, flexShrink, flexBasis, alignSelf, width }}
      onPressIn={e => { down(); if (haptics && !rest.disabled) haptic.tap(); onPressIn?.(e); }}
      onPressOut={e => { up(); onPressOut?.(e); }}>
      <Animated.View style={[inner, { flexGrow: flex || flexGrow ? 1 : 0 }, a, rest.disabled && { opacity: 0.4 }]}>{children}</Animated.View>
    </Pressable>
  );
}

const variants = {
  primary: { bg: Game.green, edge: Game.greenDark, fg: '#fff' },
  secondary: { bg: Game.surfaceHi, edge: Game.line, fg: Game.text },
  blue: { bg: Game.blue, edge: Game.blueDark, fg: '#fff' },
  danger: { bg: Game.red, edge: Game.redDark, fg: '#fff' },
  gold: { bg: Game.gold, edge: Game.orangeDark, fg: Game.bg },
} as const;
const EDGE = 4;

/** Chunky "3D" button: the face sinks onto its darker edge on press-in (transform only, no layout pass). */
export function GameButton({ title, onPress, variant = 'primary', disabled, loading, style, icon }: {
  title: string; onPress?: () => void; variant?: keyof typeof variants;
  disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle>; icon?: keyof typeof Icon.glyphMap;
}) {
  const v = variants[variant];
  const off = !!(disabled || loading);
  const { p, in: down, out: up } = usePress();
  const face = useAnimatedStyle(() => ({ transform: [{ translateY: EDGE * p.get() }] }));
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={title}
      accessibilityState={{ disabled: off, busy: !!loading }}
      disabled={off} pressRetentionOffset={20}
      onPressIn={() => { down(); haptic.press(); }} onPressOut={up}
      onPress={onPress}
      style={[{ borderRadius: Radius.md, borderCurve: 'continuous', backgroundColor: v.edge, paddingBottom: EDGE, opacity: disabled ? 0.4 : 1 }, style]}>
      <Animated.View style={[{
        backgroundColor: v.bg, borderRadius: Radius.md, borderCurve: 'continuous', minHeight: 52, paddingHorizontal: Spacing.three,
        flexDirection: 'row', gap: Spacing.two, alignItems: 'center', justifyContent: 'center',
      }, face]}>
        {loading ? <ActivityIndicator color={v.fg} /> : <>
          {icon && <Icon name={icon} size={20} color={v.fg} />}
          <Text style={[Type.headline, { color: v.fg, textTransform: 'uppercase', letterSpacing: 0.8 }]}>{title}</Text>
        </>}
      </Animated.View>
    </Pressable>
  );
}

/** Fill eases to its new value (absolute, childless fill: animating width is safe here). */
export function ProgressBar({ value, color = Game.green }: { value: number; color?: string }) {
  const pct = Math.max(4, Math.min(1, value) * 100);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={{ height: 14, borderRadius: Radius.full, backgroundColor: Game.surfaceHi, overflow: 'hidden', alignSelf: 'stretch' }}>
      <Animated.View style={{
        position: 'absolute', left: 0, top: 0, bottom: 0, width: `${pct}%`, borderRadius: Radius.full, backgroundColor: color,
        transitionProperty: 'width', transitionDuration: 500, transitionTimingFunction: CSS_EASE_OUT,
      }}>
        <View style={{ position: 'absolute', left: 6, right: 6, top: 3, height: 3, borderRadius: 2, backgroundColor: '#ffffff40' }} />
      </Animated.View>
    </View>
  );
}
