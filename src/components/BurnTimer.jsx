import { useEffect, useState } from 'react';
import { Pressable, Text, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import Card from './Card';
import BurnerScene from './BurnerScene';
import { colors } from '../lib/theme';
import { loadJSON, saveJSON } from '../lib/storage';
import { scheduleBurnAlerts, cancelBurnAlerts } from '../lib/notifications';

const ACTIVE_KEY = 'activeBurn';
const clamp01 = (n) => Math.min(Math.max(n, 0), 1);

export default function BurnTimer({ drops, minutes, disabled }) {
  const [burn, setBurn] = useState(null); // { startAt, endAt, ids, drops } while a burn is running
  const [now, setNow] = useState(Date.now());
  const [resumed, setResumed] = useState(false); // true when a running burn was restored on app open
  const [lastProgress, setLastProgress] = useState(0); // oil level to keep showing after a burn ends

  // Restore a running burn if the app was closed and reopened.
  useEffect(() => {
    loadJSON(ACTIVE_KEY, null).then((saved) => {
      if (saved && saved.endAt > Date.now()) {
        setResumed(true);
        setNow(Date.now());
        setBurn(saved);
      } else if (saved) {
        saveJSON(ACTIVE_KEY, null);
      }
    });
  }, []);

  // Tick once a second. Remaining time comes from the end timestamp,
  // so it stays correct even if the app was in the background.
  useEffect(() => {
    if (!burn) return;
    const timer = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= burn.endAt) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        saveJSON(ACTIVE_KEY, null);
        setLastProgress(1);
        setBurn(null);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [burn]);

  async function start() {
    const startAt = Date.now();
    const ids = await scheduleBurnAlerts(minutes);
    const next = { startAt, endAt: startAt + minutes * 60_000, ids, drops };
    await saveJSON(ACTIVE_KEY, next);
    setResumed(false);
    setLastProgress(0);
    setNow(startAt);
    setBurn(next);

    // Log the burn so the refill tracker can estimate oil use.
    const sessions = await loadJSON('sessions', []);
    await saveJSON('sessions', [...sessions, drops]);
  }

  async function endEarly() {
    await cancelBurnAlerts(burn.ids);
    await saveJSON(ACTIVE_KEY, null);
    setLastProgress(clamp01((Date.now() - burn.startAt) / (burn.endAt - burn.startAt)));
    setBurn(null);
  }

  const secondsLeft = burn ? Math.max(0, Math.round((burn.endAt - now) / 1000)) : 0;
  const display = burn
    ? `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`
    : `${minutes} min`;

  const progress = burn ? clamp01((now - burn.startAt) / (burn.endAt - burn.startAt)) : lastProgress;

  return (
    <Card>
      <BurnerScene
        running={!!burn}
        drops={burn ? burn.drops : drops}
        progress={progress}
        skipIntro={resumed}
      />

      <Text style={styles.time}>{display}</Text>
      <Text style={styles.note}>
        {burn
          ? 'Burning. Stay nearby and never leave the candle unattended.'
          : 'You will get a check-in halfway and a reminder to extinguish at the end.'}
      </Text>

      {burn ? (
        <Pressable style={[styles.button, styles.stop]} onPress={endEarly}>
          <Text style={styles.buttonText}>End early</Text>
        </Pressable>
      ) : (
        <Pressable
          style={[styles.button, disabled && styles.disabled]}
          onPress={start}
          disabled={disabled}
        >
          <Text style={styles.buttonText}>Start burn ({drops} drops)</Text>
        </Pressable>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  time: {
    fontSize: 44,
    fontWeight: '700',
    color: colors.green,
    textAlign: 'center',
    marginTop: 14,
    marginBottom: 4,
  },
  note: { color: colors.muted, marginBottom: 14, lineHeight: 20, textAlign: 'center' },
  button: {
    backgroundColor: colors.green,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  stop: { backgroundColor: colors.danger },
  disabled: { opacity: 0.4 },
  buttonText: { color: '#fff', fontWeight: '700' },
});
