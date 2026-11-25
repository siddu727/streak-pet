/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

// Game brand: one fixed dark palette on purpose (the pet "room" is always night-mode).
export const Game = {
  bg: '#101318',
  surface: '#1A1F27',
  surfaceHi: '#242A35',
  line: '#2C3340',
  text: '#F4F6FA',
  muted: '#8B94A5',
  green: '#58CC02', greenDark: '#3F9A00',
  blue: '#1CB0F6', blueDark: '#1588BF',
  orange: '#FF9600', orangeDark: '#CC7700',
  red: '#FF4B4B', redDark: '#C43636',
  gold: '#FFC800',
  purple: '#CE82FF',
} as const;

export const Radius = { sm: 10, md: 16, lg: 24, full: 9999 } as const;

export const Type = {
  hero: { fontSize: 28, fontWeight: '900', color: Game.text, letterSpacing: -0.5 },
  title: { fontSize: 20, fontWeight: '800', color: Game.text },
  headline: { fontSize: 17, fontWeight: '700', color: Game.text },
  body: { fontSize: 15, fontWeight: '500', color: Game.text },
  caption: { fontSize: 13, fontWeight: '600', color: Game.muted },
  label: { fontSize: 13, fontWeight: '800', color: Game.muted, letterSpacing: 1, textTransform: 'uppercase' },
} as const;
