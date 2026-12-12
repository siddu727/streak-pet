import { requireOptionalNativeModule } from 'expo';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { dayStreak, petArtKey, petMood, State, today } from '@/lib/game';
import { PET_ART } from '@/lib/pet-art';

// Expo Go lacks the widget's native module, and importing expo-widgets there crashes the app, so load it only when present.
const native = requireOptionalNativeModule<{ widgetsDirectory: string }>('ExpoWidgets');

/** Copies the pet's current picture into the shared App Group folder and pushes fresh props to the widget. */
export async function updatePetWidget(s: State) {
  if (!native?.widgetsDirectory) return;
  const widget = require('./pet-widget-layout.ios').default;
  try {
    const key = petArtKey(s.pet, s.food);
    const asset = await Asset.fromModule(PET_ART[key]).downloadAsync();
    const dest = new File(`${native.widgetsDirectory}/${key}.png`);
    if (!dest.exists) new File(asset.localUri!).copy(dest);
    const { streak, atRisk, doneToday } = dayStreak(s);
    const n = s.pet.name;
    const line = s.pet.dead ? `${n} is gone 🪦` : atRisk ? `${n} is scared. Save the streak!` : petMood(s.pet, s.food) === 'sad' ? `${n} is hungry 🥺` : doneToday ? `${n} is happy 💛` : `${n} is waiting for you`;
    const d = today();
    widget.updateSnapshot({ name: n, streak, line, image: dest.uri, atRisk, done: s.tasks.filter(t => t.lastDone === d).length, total: s.tasks.length });
  } catch {} // the widget is a nicety; never block the app on it
}
