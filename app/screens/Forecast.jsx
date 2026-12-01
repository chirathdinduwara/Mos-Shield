import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
} from "react-native";
import * as Location from "expo-location";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scoreHour, activityLevel } from "../../src/util/mosActivity";

const FALLBACK = { lat: 6.9271, lon: 79.8612, label: "Colombo, Sri Lanka" };

const COLORS = {
  dark: "#0b1f14",
  green: "#1f5c3a",
  terracotta: "#c0653a",
  muted: "#5c6b60",
  border: "#cfdccf",
  background: "#f2f7f3",
  card: "#fafdfa",
};

const LEVELS = {
  High: { color: "#b23a3a", tint: "#f8e4e4", message: "High activity" },
  Moderate: { color: "#b9770e", tint: "#fbf0dc", message: "Moderate activity" },
  Low: { color: "#1f5c3a", tint: "#e0efe5", message: "Low activity" },
};

function formatHour(hour) {
  const suffix = hour >= 12 ? "PM" : "AM";
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}:00 ${suffix}`;
}

async function getPlaceLabel(lat, lon) {
  try {
    const [place] = await Location.reverseGeocodeAsync({
      latitude: lat,
      longitude: lon,
    });
    if (!place) return null;
    const area =
      place.city || place.district || place.subregion || place.region;
    const parts = [area, place.country].filter(Boolean);
    return parts.length ? parts.join(", ") : null;
  } catch {
    return null;
  }
}

async function fetchForecast(lat, lon) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,wind_speed_10m` +
    `&timezone=auto&forecast_days=2`;

  const res = await fetch(url);
  if (!res.ok) throw new Error("Weather request failed");
  const { hourly } = await res.json();

  const cutoff = Date.now() - 60 * 60 * 1000;

  return hourly.time
    .map((time, i) => {
      const hour = Number(time.slice(11, 13));
      const temp = hourly.temperature_2m[i];
      const humidity = hourly.relative_humidity_2m[i];
      const score = scoreHour({
        temp,
        humidity,
        precipProb: hourly.precipitation_probability[i],
        wind: hourly.wind_speed_10m[i],
        hour,
      });
      return {
        key: time,
        date: time.slice(0, 10),
        hour,
        temp,
        humidity,
        level: activityLevel(score),
      };
    })
    .filter((row) => new Date(row.key).getTime() >= cutoff)
    .slice(0, 24);
}

function LocationPill({ place }) {
  return (
    <View style={styles.pill}>
      <View style={styles.pillDot} />
      <Text style={styles.pillText} numberOfLines={1}>
        {place.label}
      </Text>
      {place.isDefault ? <Text style={styles.pillTag}>Default</Text> : null}
    </View>
  );
}

function CurrentCard({ row }) {
  const level = LEVELS[row.level] || LEVELS.Low;

  return (
    <View style={styles.currentCard}>
      <Text style={styles.currentLabel}>Right now</Text>
      <View style={[styles.badge, { backgroundColor: level.tint }]}>
        <Text style={[styles.badgeText, { color: level.color }]}>
          {level.message}
        </Text>
      </View>
      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{Math.round(row.temp)}°C</Text>
          <Text style={styles.statLabel}>Temperature</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>{Math.round(row.humidity)}%</Text>
          <Text style={styles.statLabel}>Humidity</Text>
        </View>
      </View>
    </View>
  );
}

function TipCard({ next }) {
  return (
    <View style={styles.tipCard}>
      <Text style={styles.tipTitle}>
        {next ? "Best time to light your burner" : "All clear"}
      </Text>
      <Text style={styles.tipText}>
        {next
          ? `Activity is likely high around ${formatHour(next.hour)}.`
          : "Activity looks low for the next 24 hours."}
      </Text>
    </View>
  );
}

function ForecastRow({ item, firstDate }) {
  const level = LEVELS[item.level] || LEVELS.Low;
  const dayLabel = item.date === firstDate ? "Today" : "Tomorrow";

  return (
    <View style={styles.row}>
      <View style={styles.rowTime}>
        <Text style={styles.rowHour}>{formatHour(item.hour)}</Text>
        <Text style={styles.rowDay}>{dayLabel}</Text>
      </View>
      <Text style={styles.rowWeather}>
        {Math.round(item.temp)}°C · {Math.round(item.humidity)}%
      </Text>
      <View style={[styles.rowBadge, { backgroundColor: level.tint }]}>
        <Text style={[styles.rowBadgeText, { color: level.color }]}>
          {item.level}
        </Text>
      </View>
    </View>
  );
}

export default function Forecast() {
  const insets = useSafeAreaInsets();
  const [rows, setRows] = useState(null);
  const [place, setPlace] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);

      let lat = FALLBACK.lat;
      let lon = FALLBACK.lon;
      let label = FALLBACK.label;
      let isDefault = true;

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        lat = pos.coords.latitude;
        lon = pos.coords.longitude;
        isDefault = false;
        label =
          (await getPlaceLabel(lat, lon)) ||
          `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
      }

      const list = await fetchForecast(lat, lon);
      setPlace({ label, isDefault });
      setRows(list);
    } catch {
      setError("Could not load the forecast. Check your connection.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const header = (
    <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
      <Text style={styles.title}>Mosquito activity</Text>
      <Text style={styles.subtitle}>Next 24 hours</Text>
      {place ? <LocationPill place={place} /> : null}
    </View>
  );

  if (error) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <Pressable style={styles.retry} onPress={load}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (!rows) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.green} />
          <Text style={styles.loading}>Finding your location...</Text>
        </View>
      </View>
    );
  }

  const next = rows.find((r) => r.level === "High");
  const firstDate = rows[0]?.date;

  return (
    <View style={styles.screen}>
      {header}
      <FlatList
        data={rows}
        keyExtractor={(item) => item.key}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 24 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.green}
          />
        }
        ListHeaderComponent={
          <View>
            {rows[0] ? <CurrentCard row={rows[0]} /> : null}
            <TipCard next={next} />
            <Text style={styles.sectionTitle}>Hourly forecast</Text>
          </View>
        }
        renderItem={({ item }) => (
          <ForecastRow item={item} firstDate={firstDate} />
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.dark,
    paddingHorizontal: 20,
    paddingBottom: 22,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  title: { color: "#fff", fontSize: 26, fontWeight: "700" },
  subtitle: { color: "rgba(255,255,255,0.7)", marginTop: 2, fontSize: 14 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginTop: 14,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.12)",
    maxWidth: "100%",
  },
  pillDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#ffb35a",
    marginRight: 8,
  },
  pillText: { color: "#fff", fontWeight: "600", fontSize: 14, flexShrink: 1 },
  pillTag: {
    color: "#ffb35a",
    fontSize: 11,
    fontWeight: "700",
    marginLeft: 8,
    textTransform: "uppercase",
  },
  listContent: { padding: 16 },
  currentCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 18,
    alignItems: "center",
  },
  currentLabel: { color: COLORS.muted, fontSize: 13, marginBottom: 10 },
  badge: { paddingVertical: 8, paddingHorizontal: 18, borderRadius: 20 },
  badgeText: { fontSize: 18, fontWeight: "700" },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 18,
    alignSelf: "stretch",
  },
  stat: { flex: 1, alignItems: "center" },
  statValue: { fontSize: 22, fontWeight: "700", color: COLORS.green },
  statLabel: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  statDivider: { width: 1, height: 32, backgroundColor: COLORS.border },
  tipCard: {
    marginTop: 12,
    backgroundColor: "#fbeee6",
    borderRadius: 14,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.terracotta,
  },
  tipTitle: { color: COLORS.terracotta, fontWeight: "700", marginBottom: 2 },
  tipText: { color: "#3b2a20", lineHeight: 20 },
  sectionTitle: {
    marginTop: 22,
    marginBottom: 10,
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.dark,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  rowTime: { flex: 1.2 },
  rowHour: { fontSize: 15, fontWeight: "600", color: COLORS.dark },
  rowDay: { fontSize: 12, color: COLORS.muted, marginTop: 1 },
  rowWeather: { flex: 1.2, color: COLORS.muted, fontSize: 13 },
  rowBadge: { paddingVertical: 5, paddingHorizontal: 12, borderRadius: 14 },
  rowBadgeText: { fontWeight: "700", fontSize: 13 },
  separator: { height: 1, backgroundColor: COLORS.border },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  loading: { marginTop: 12, color: COLORS.muted },
  error: { color: "#b23a3a", textAlign: "center", marginBottom: 16 },
  retry: {
    backgroundColor: COLORS.green,
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 12,
  },
  retryText: { color: "#fff", fontWeight: "700" },
});
