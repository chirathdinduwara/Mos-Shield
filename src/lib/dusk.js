import SunCalc from 'suncalc';
import * as Notifications from 'expo-notifications';
import { loadJSON, saveJSON } from './storage';

const KEY = 'duskReminderId';

function reminderTime(date, lat, lon, minutesBefore) {
  const { sunset } = SunCalc.getTimes(date, lat, lon);
  return new Date(sunset.getTime() - minutesBefore * 60_000);
}

// Schedules one reminder for the next dusk and replaces any earlier one.
// Call it whenever the app opens so the reminder is always set for the next evening.
export async function scheduleDuskReminder(lat, lon, minutesBefore = 30) {
  const oldId = await loadJSON(KEY, null);
  if (oldId) await Notifications.cancelScheduledNotificationAsync(oldId);

  const day = new Date();
  let when = reminderTime(day, lat, lon, minutesBefore);
  if (when <= new Date()) {
    day.setDate(day.getDate() + 1);
    when = reminderTime(day, lat, lon, minutesBefore);
  }

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Evening routine',
      body: 'Ready to light your Mos Shield burner for the evening?',
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
  });

  await saveJSON(KEY, id);
  return id;
}
