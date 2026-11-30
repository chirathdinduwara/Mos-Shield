import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestNotifPermission() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Mos Shield reminders',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

// Schedules a halfway check-in and an extinguish alert.
// Returns the notification IDs so they can be cancelled if the user ends early.
export async function scheduleBurnAlerts(minutes) {
  const DATE = Notifications.SchedulableTriggerInputTypes.DATE;
  const at = (m) => new Date(Date.now() + m * 60_000);

  const checkId = await Notifications.scheduleNotificationAsync({
    content: { title: 'Quick check', body: 'Is the candle still safely in its burner?' },
    trigger: { type: DATE, date: at(minutes / 2) },
  });

  const doneId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Time to extinguish',
      body: 'Please blow out the candle and let the burner cool.',
    },
    trigger: { type: DATE, date: at(minutes) },
  });

  return [checkId, doneId];
}

export async function cancelBurnAlerts(ids) {
  await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
}
