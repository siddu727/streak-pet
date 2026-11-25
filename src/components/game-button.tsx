import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Platform, Pressable, StyleProp, Text, View, ViewStyle } from 'react-native';
import { Game, Radius, Spacing, Type } from '@/constants/theme';

const variants = {
  primary: { bg: Game.green, edge: Game.greenDark, fg: '#fff' },
  secondary: { bg: Game.surfaceHi, edge: Game.line, fg: Game.text },
  blue: { bg: Game.blue, edge: Game.blueDark, fg: '#fff' },
  danger: { bg: Game.red, edge: Game.redDark, fg: '#fff' },
} as const;

/** Chunky "3D" button: the darker bottom edge collapses when pressed. */
export function GameButton({ title, onPress, variant = 'primary', disabled, loading, style }: {
  title: string; onPress?: () => void; variant?: keyof typeof variants;
  disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const v = variants[variant];
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={title}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      disabled={disabled || loading}
      onPress={() => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); onPress?.(); }}
      style={({ pressed }) => [{
        backgroundColor: v.bg, borderRadius: Radius.md, borderCurve: 'continuous',
        borderBottomWidth: pressed ? 0 : 4, borderBottomColor: v.edge,
        marginTop: pressed ? 4 : 0, minHeight: 52, paddingHorizontal: Spacing.three,
        alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : 1,
      }, style]}>
      {loading ? <ActivityIndicator color={v.fg} />
        : <Text style={[Type.headline, { color: v.fg, textTransform: 'uppercase', letterSpacing: 0.8 }]}>{title}</Text>}
    </Pressable>
  );
}

export function ProgressBar({ value, color = Game.green }: { value: number; color?: string }) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={{ height: 14, borderRadius: Radius.full, backgroundColor: Game.surfaceHi, overflow: 'hidden', alignSelf: 'stretch' }}>
      <View style={{ width: `${Math.max(4, value * 100)}%`, height: '100%', borderRadius: Radius.full, backgroundColor: color }} />
    </View>
  );
}
