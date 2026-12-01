const LEVEL_HIGH = 65;
const LEVEL_MODERATE = 35;

function trapezoid(x, a, b, c, d) {
  if (x <= a || x >= d) return 0;
  if (x < b) return (x - a) / (b - a);
  if (x <= c) return 1;
  return (d - x) / (d - c);
}

function timeFactor(hour) {
  const dawnPeak = trapezoid(hour, 4, 6, 9, 11);
  const duskPeak = trapezoid(hour, 14, 16, 18, 20);
  const peak = Math.max(dawnPeak, duskPeak);
  const base = hour >= 7 && hour <= 17 ? 0.6 : 0.25;
  return Math.max(base, peak);
}

function temperatureScore(temp) {
  return trapezoid(temp, 16, 26, 31, 38);
}

function humidityScore(humidity) {
  return trapezoid(humidity, 40, 70, 100, 101);
}

function rainScore(precipProb) {
  return 0.3 + 0.7 * trapezoid(precipProb, 0, 30, 70, 110);
}

function windFactor(wind) {
  if (wind <= 10) return 1;
  if (wind <= 20) return 0.8;
  if (wind <= 30) return 0.55;
  return 0.35;
}

export function scoreHour({ temp, humidity, precipProb, wind, hour }) {
  const environment =
    temperatureScore(temp) * 45 +
    humidityScore(humidity) * 30 +
    rainScore(precipProb) * 25;

  const score = environment * timeFactor(hour) * windFactor(wind);

  return Math.round(Math.min(Math.max(score, 0), 100));
}

export function activityLevel(score) {
  if (score >= LEVEL_HIGH) return "High";
  if (score >= LEVEL_MODERATE) return "Moderate";
  return "Low";
}
