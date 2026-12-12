import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { aspectRatio, containerBackground, font, foregroundStyle, resizable } from '@expo/ui/swift-ui/modifiers';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { createWidget, widgetsDirectory, type WidgetEnvironment } from 'expo-widgets';
import { dayStreak, petArtKey, petMood, State, today } from '@/lib/game';
import { PET_ART } from '@/lib/pet-art';

type Props = { name: string; streak: number; line: string; image: string; atRisk: boolean; done: number; total: number };

// Runs in the widget extension: no hooks, no imports, no outer constants (expo-widgets rule).
const PetWidget = (p: Props, env: WidgetEnvironment) => {
  'widget';
  const orange = '#FF9600';
  const text = p.atRisk ? '#FF4B4B' : orange;
  const pic = <Image uiImage={p.image} modifiers={[resizable(), aspectRatio({ contentMode: 'fit' })]} />;
  if (env.widgetFamily === 'systemMedium') {
    return (
      <HStack spacing={12} modifiers={[containerBackground('#101318', 'widget')]}>
        {pic}
        <VStack alignment="leading" spacing={4}>
          <Text modifiers={[font({ size: 34, weight: 'heavy' }), foregroundStyle(text)]}>🔥 {p.streak}</Text>
          <Text modifiers={[font({ size: 13, weight: 'bold' }), foregroundStyle('#8B94A5')]}>DAY STREAK · {p.done}/{p.total} TODAY</Text>
          <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle('#F4F6FA')]}>{p.line}</Text>
          <Spacer />
        </VStack>
      </HStack>
    );
  }
  return (
    <VStack spacing={2} modifiers={[containerBackground('#101318', 'widget')]}>
      {pic}
      <Text modifiers={[font({ size: 20, weight: 'heavy' }), foregroundStyle(text)]}>🔥 {p.streak}</Text>
      <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle('#F4F6FA')]}>{p.line}</Text>
    </VStack>
  );
};

const widget = createWidget('PetWidget', PetWidget, { name: 'Your pet', streak: 0, line: 'Open the app to hatch me', image: '', atRisk: false, done: 0, total: 0 });

/** Copies the pet's current picture into the shared App Group folder and pushes fresh props to the widget. */
export async function updatePetWidget(s: State) {
  if (!widgetsDirectory) return;
  try {
    const key = petArtKey(s.pet, s.food);
    const asset = await Asset.fromModule(PET_ART[key]).downloadAsync();
    const dest = new File(`${widgetsDirectory}/${key}.png`);
    if (!dest.exists) new File(asset.localUri!).copy(dest);
    const { streak, atRisk, doneToday } = dayStreak(s);
    const n = s.pet.name;
    const line = s.pet.dead ? `${n} is gone 🪦` : atRisk ? `${n} is scared. Save the streak!` : petMood(s.pet, s.food) === 'sad' ? `${n} is hungry 🥺` : doneToday ? `${n} is happy 💛` : `${n} is waiting for you`;
    const d = today();
    widget.updateSnapshot({ name: n, streak, line, image: dest.uri, atRisk, done: s.tasks.filter(t => t.lastDone === d).length, total: s.tasks.length });
  } catch {} // the widget is a nicety; never block the app on it
}
