import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// 8pm nudges for the next week, skipping today once everything is done. Rescheduled whenever that changes.
export async function scheduleDailyReminder(petName: string, doneToday: boolean) {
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
  } catch {} // reminders are a nicety; never block the app on them
}
