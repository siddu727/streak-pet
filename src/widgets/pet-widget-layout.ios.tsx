// The widget's layout. Loaded only in a real build: Expo Go has no ExpoWidgets native module.
import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { aspectRatio, containerBackground, font, foregroundStyle, resizable } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type PetWidgetProps = { name: string; streak: number; line: string; image: string; atRisk: boolean; done: number; total: number };

// Runs in the widget extension: no hooks, no imports, no outer constants (expo-widgets rule).
const PetWidget = (p: PetWidgetProps, env: WidgetEnvironment) => {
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

export default createWidget('PetWidget', PetWidget, { name: 'Your pet', streak: 0, line: 'Open the app to hatch me', image: '', atRisk: false, done: 0, total: 0 });

