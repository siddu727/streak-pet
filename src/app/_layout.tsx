import { Stack } from 'expo-router';
import { GameProvider } from '@/lib/store';
import { Game } from '@/constants/theme';

export default function Layout() {
  return (
    <GameProvider>
      <Stack screenOptions={{ headerStyle: { backgroundColor: Game.bg }, headerShadowVisible: false, headerTintColor: Game.text, headerTitleStyle: { fontWeight: '800' }, contentStyle: { backgroundColor: Game.bg } }}>
        <Stack.Screen name="index" options={{ title: 'Streak Pet' }} />
        <Stack.Screen name="store" options={{ title: 'Store' }} />
        <Stack.Screen name="account" options={{ title: 'Account', presentation: 'formSheet' }} />
        <Stack.Screen name="verify/[taskId]" options={{ title: 'Prove it', presentation: 'fullScreenModal' }} />
        <Stack.Screen name="focus/[taskId]" options={{ title: 'Focus', presentation: 'fullScreenModal', gestureEnabled: false }} />
        <Stack.Screen name="start/[taskId]" options={{ title: 'Just start', presentation: 'fullScreenModal' }} />
      </Stack>
    </GameProvider>
  );
}
