import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { fmtTime } from './game';

// shortcut: these are notifications, not true alarms. They follow silent mode/Focus and can't force you up. A loud alarm needs a native dev build.
// 8pm nudges for the next week (skipping today once everything is done), plus a daily alarm 30 min before and at each wake time.
export async function scheduleDailyReminder(petName: string, doneToday: boolean, wakeTimes: number[] = []) {
  if (Platform.OS === 'web') return;
  try {
    const { granted } = await Notifications.requestPermissionsAsync();
    if (!granted) return;
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (let d = doneToday ? 1 : 0; d < 7; d++) {
      const at = new Date(); at.setDate(at.getDate() + d); at.setHours(20, 0, 0, 0);
      if (at.getTime() <= Date.now()) continue;
      await Notifications.scheduleNotificationAsync({
        content: { title: `${petName} is hungry 🍗`, body: 'Finish your tasks to feed them before midnight.' },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
      });
    }
    for (const m of new Set(wakeTimes)) {
      for (const [at, title, body] of [
        [m - 30, `Wake up, ${petName} is waiting ☀️`, `30 min until your ${fmtTime(m)} goal. Get up and snap your proof.`],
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
