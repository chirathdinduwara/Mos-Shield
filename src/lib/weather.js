import * as Location from 'expo-location';

const COLOMBO = { lat: 6.9271, lon: 79.8612 };

export async function getCoords() {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return COLOMBO;
    const pos = await Location.getCurrentPositionAsync({});
    return { lat: pos.coords.latitude, lon: pos.coords.longitude };
  } catch {
    return COLOMBO;
  }
}

// Open-Meteo is free and needs no API key.
export async function getActivityForecast() {
  const { lat, lon } = await getCoords();
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&hourly=temperature_2m,relative_humidity_2m,precipitation_probability` +
    `&timezone=auto&forecast_days=1`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('Forecast request failed');
  const data = await res.json();
  return { ...data.hourly, lat, lon };
}

// A simple rule of thumb for the app. It is not a medical or disease-risk score.
export function activityLevel(temp, humidity, rain) {
  if (temp >= 24 && humidity >= 70 && rain < 50) return 'High';
  if (temp >= 22 && humidity >= 60) return 'Medium';
  return 'Low';
}
