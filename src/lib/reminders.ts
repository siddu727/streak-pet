import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { fmtTime, petArtKey, State } from './game';
import { planNudges } from './nudges';
import { PET_ART } from './pet-art';

// iOS moves an attachment file into its own store, so every notification needs its own copy of the picture.
async function petPicture(key: string, n: number) {
  if (Platform.OS !== 'ios') return undefined; // shortcut: Android shows text only; a picture there needs a custom notification layout
  const asset = await Asset.fromModule(PET_ART[key]).downloadAsync();
  const copy = new File(Paths.cache, `nudge-${n}-${key}.png`);
  if (copy.exists) copy.delete();
  new File(asset.localUri!).copy(copy);
  return [{ identifier: 'pet', url: copy.uri, type: 'image/png', typeHint: 'public.png' }];
}

// shortcut: these are notifications, not true alarms. They follow silent mode/Focus and can't force you up. A loud alarm needs a native dev build.
/** Replaces every scheduled notification with the pet's plan for the coming week, plus the wake-up alarms. */
export async function scheduleReminders(s: State) {
  if (Platform.OS === 'web') return;
  try {
    const { granted } = await Notifications.requestPermissionsAsync();
    if (!granted) return;
    await Notifications.cancelAllScheduledNotificationsAsync();
    const nudges = planNudges(s);
    for (const [i, n] of nudges.entries()) {
      const key = petArtKey(s.pet, n.sad ? 0 : 1);
      await Notifications.scheduleNotificationAsync({
        content: { title: n.title, body: n.body, sound: n.sad ? 'default' : undefined, attachments: await petPicture(key, i).catch(() => undefined) },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at },
      });
    }
    const name = s.pet.name;
    for (const m of new Set(s.tasks.flatMap(t => (t.wakeBy ? [t.wakeBy] : [])))) {
      for (const [at, title, body] of [
        [m - 30, `Wake up, ${name} is waiting ☀️`, `30 min until your ${fmtTime(m)} goal. Get up and snap your proof.`],
        [m, `Last call ⏰`, `It's ${fmtTime(m)}. Prove you're up now or the streak slips.`],
      ] as const) {
        await Notifications.scheduleNotificationAsync({
          content: { title, body, sound: 'default' },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: Math.floor(at / 60), minute: at % 60 },
        });
      }
    }
  } catch {} // reminders are a nicety; never block the app on them
}
