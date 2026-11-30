import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Rect,
  Ellipse,
  Circle,
  Path,
  G,
} from "react-native-svg";
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";

const AEllipse = Animated.createAnimatedComponent(Ellipse);
const ACircle = Animated.createAnimatedComponent(Circle);
const APath = Animated.createAnimatedComponent(Path);

const W = 300;
const H = 380;
const OIL_TOP_Y = 134;
const WICK_Y = 298;
const DROP_GAP = 300;
const MAX_DROPS = 10;

const ACTIVE_KEY = "activeBurn";
const SESSIONS_KEY = "sessions";
const MIN_DROPS = 1;
const DROP_MINUTES = 36;

const LEAF = "M0 -14 C12 -8 12 8 0 14 C-12 8 -12 -8 0 -14 Z";

const COLORS = {
  green: "#1f5c3a",
  terracotta: "#c0653a",
  muted: "#5c6b60",
  danger: "#b23a3a",
  border: "#cfdccf",
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const clamp = (n, lo, hi) => Math.min(Math.max(n, lo), hi);

function formatClock(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`;
  }
  return `${minutes}:${seconds}`;
}

function formatDuration(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} h`;
  return `${hours} h ${minutes} min`;
}

async function loadJSON(key, fallback) {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

async function saveJSON(key, value) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

async function scheduleAlerts(minutes) {
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== "granted") return [];

    const DATE = Notifications.SchedulableTriggerInputTypes.DATE;
    const timeFromNow = (m) => new Date(Date.now() + m * 60_000);

    const checkId = await Notifications.scheduleNotificationAsync({
      content: {
        title: "Quick check",
        body: "Is the candle still safely in its burner?",
      },
      trigger: { type: DATE, date: timeFromNow(minutes / 2) },
    });

    const doneId = await Notifications.scheduleNotificationAsync({
      content: {
        title: "Time to extinguish",
        body: "Please blow out the candle and let the burner cool.",
      },
      trigger: { type: DATE, date: timeFromNow(minutes) },
    });

    return [checkId, doneId];
  } catch {
    return [];
  }
}

async function cancelAlerts(ids) {
  try {
    await Promise.all(
      (ids || []).map((id) =>
        Notifications.cancelScheduledNotificationAsync(id),
      ),
    );
  } catch {}
}

function oilShape(progress) {
  "worklet";
  const lower = 0.8 * progress;
  const rx = 78 - lower * 32;
  return { cy: OIL_TOP_Y + lower * 16, rx, ry: rx * 0.2 };
}

function flamePath(base, height, width, tilt) {
  "worklet";
  return (
    `M150 ${base} ` +
    `C${150 - 10 * width} ${base - 6} ${150 - 7 * width} ${base - height * 0.55} ${150 + tilt} ${base - height} ` +
    `C${150 + 7 * width} ${base - height * 0.55} ${150 + 10 * width} ${base - 6} 150 ${base} Z`
  );
}

function Puff({
  t,
  power,
  gain,
  index,
  count,
  speed,
  x0,
  y0,
  height,
  r0,
  grow,
  sway,
  maxOpacity,
}) {
  const props = useAnimatedProps(() => {
    const p = (t.value * speed + index / count) % 1;
    return {
      cx: x0 + Math.sin(p * 6.283 + index * 1.7) * sway * p,
      cy: y0 - p * height,
      r: r0 + p * grow,
      opacity: gain.value * power.value * Math.sin(p * Math.PI) * maxOpacity,
    };
  });

  return (
    <ACircle
      animatedProps={props}
      cx={x0}
      cy={y0}
      r={r0}
      fill="url(#smoke)"
      opacity={0}
    />
  );
}

function Drop({ index, running, skipIntro }) {
  const fall = useSharedValue(0);
  const ripple = useSharedValue(0);
  const offsetX = ((index % 3) - 1) * 14;

  useEffect(() => {
    if (running && !skipIntro) {
      fall.value = 0;
      ripple.value = 0;
      fall.value = withDelay(
        index * DROP_GAP,
        withTiming(1, { duration: 520, easing: Easing.in(Easing.quad) }),
      );
      ripple.value = withDelay(
        index * DROP_GAP + 520,
        withTiming(1, { duration: 800 }),
      );
    } else {
      fall.value = running ? 1 : 0;
      ripple.value = running ? 1 : 0;
    }
  }, [running, skipIntro, index]);

  const dropProps = useAnimatedProps(() => ({
    cy: 28 + fall.value * (OIL_TOP_Y - 28),
    opacity: fall.value > 0 && fall.value < 1 ? 1 : 0,
  }));

  const rippleProps = useAnimatedProps(() => {
    const rx = 4 + ripple.value * 30;
    return {
      rx,
      ry: rx * 0.2,
      strokeOpacity:
        ripple.value > 0 && ripple.value < 1 ? (1 - ripple.value) * 0.8 : 0,
    };
  });

  return (
    <>
      <AEllipse
        animatedProps={dropProps}
        cx={150 + offsetX}
        cy={28}
        rx={3.5}
        ry={5.5}
        fill="#e9c84a"
        opacity={0}
      />
      <AEllipse
        animatedProps={rippleProps}
        cx={150 + offsetX}
        cy={OIL_TOP_Y}
        rx={4}
        ry={1}
        fill="none"
        stroke="#fff3b0"
        strokeWidth={1.2}
        strokeOpacity={0}
      />
    </>
  );
}

function GlowLeaf({ x, y, rotate, flame, flicker }) {
  const props = useAnimatedProps(() => ({
    opacity: Math.min(flame.value, 1) * (0.35 + 0.35 * flicker.value),
  }));

  return (
    <G transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <Path d={LEAF} fill="#2a0f05" opacity={0.85} />
      <APath animatedProps={props} d={LEAF} fill="#ffb35a" opacity={0} />
    </G>
  );
}

function BurnerScene({
  running,
  drops,
  progress,
  skipIntro = false,
  fill = false,
  style,
}) {
  const dropCount = clamp(Math.round(drops) || 0, 0, MAX_DROPS);
  const introMs = skipIntro ? 0 : dropCount * DROP_GAP + 520;

  const loop = useSharedValue(0);
  const flickerFast = useSharedValue(0);
  const flickerSlow = useSharedValue(0);
  const flame = useSharedValue(0);
  const smoke = useSharedValue(0);
  const vapor = useSharedValue(0);
  const power = useSharedValue(0.7);
  const oilProgress = useSharedValue(0);

  useEffect(() => {
    loop.value = withRepeat(
      withTiming(1, { duration: 6000, easing: Easing.linear }),
      -1,
      false,
    );
    flickerFast.value = withRepeat(
      withTiming(1, { duration: 340, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
    flickerSlow.value = withRepeat(
      withTiming(1, { duration: 530, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, []);

  useEffect(() => {
    power.value = withTiming(0.55 + (0.45 * Math.min(dropCount, 8)) / 8, {
      duration: 600,
    });
  }, [dropCount]);

  useEffect(() => {
    oilProgress.value = withTiming(clamp(progress || 0, 0, 1), {
      duration: 900,
    });
  }, [progress]);

  useEffect(() => {
    if (running) {
      flame.value = withDelay(
        introMs,
        withSpring(1, { damping: 9, stiffness: 80 }),
      );
      vapor.value = withDelay(introMs + 200, withTiming(1, { duration: 1500 }));
      smoke.value = withDelay(introMs + 600, withTiming(1, { duration: 2200 }));
    } else {
      flame.value = withTiming(0, { duration: 350 });
      vapor.value = withTiming(0, { duration: 1500 });
      smoke.value = withTiming(0, { duration: 3000 });
    }
  }, [running, introMs]);

  const oilProps = useAnimatedProps(() => {
    const shape = oilShape(oilProgress.value);
    return { cy: shape.cy, rx: shape.rx, ry: shape.ry };
  });

  const oilHeatProps = useAnimatedProps(() => {
    const shape = oilShape(oilProgress.value);
    return {
      cy: shape.cy,
      rx: shape.rx,
      ry: shape.ry,
      opacity: Math.min(flame.value, 1) * (0.12 + 0.2 * flickerFast.value),
    };
  });

  const heatRingProps = useAnimatedProps(() => {
    const p = (loop.value * 3) % 1;
    const shape = oilShape(oilProgress.value);
    const rx = shape.rx * (0.15 + 0.85 * p);
    return {
      cy: shape.cy,
      rx,
      ry: rx * 0.2,
      strokeOpacity: vapor.value * (1 - p) * 0.5,
    };
  });

  const glowProps = useAnimatedProps(() => ({
    opacity: Math.min(flame.value, 1) * (0.7 + 0.3 * flickerFast.value),
  }));

  const outerFlameProps = useAnimatedProps(() => {
    const a = flame.value;
    const height = 36 * a * (0.88 + 0.2 * flickerFast.value);
    const width = a * (0.92 + 0.1 * flickerSlow.value);
    const tilt = (flickerSlow.value - 0.5) * 5 * a;
    return {
      d: flamePath(WICK_Y, height, width, tilt),
      opacity: Math.min(a, 1),
    };
  });

  const innerFlameProps = useAnimatedProps(() => {
    const a = flame.value;
    const height = 20 * a * (0.88 + 0.2 * flickerFast.value);
    const width = a * 0.55 * (0.92 + 0.1 * flickerSlow.value);
    const tilt = (flickerSlow.value - 0.5) * 3 * a;
    return {
      d: flamePath(WICK_Y, height, width, tilt),
      opacity: Math.min(a, 1),
    };
  });

  return (
    <View
      style={[
        fill
          ? { flex: 1, width: "100%" }
          : {
              width: "100%",
              maxWidth: 360,
              alignSelf: "center",
              aspectRatio: W / H,
              borderRadius: 20,
              overflow: "hidden",
            },
        style,
      ]}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMax meet"
      >
        <Defs>
          <LinearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#0b1f14" />
            <Stop offset="1" stopColor="#1d3d29" />
          </LinearGradient>
          <LinearGradient id="body" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#7d3418" />
            <Stop offset="0.3" stopColor="#d4733c" />
            <Stop offset="0.55" stopColor="#e99a62" />
            <Stop offset="0.8" stopColor="#b95a2c" />
            <Stop offset="1" stopColor="#6f2c14" />
          </LinearGradient>
          <LinearGradient id="rim" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#b85f2e" />
            <Stop offset="0.5" stopColor="#f0a46d" />
            <Stop offset="1" stopColor="#a4501f" />
          </LinearGradient>
          <LinearGradient id="cup" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#8f949a" />
            <Stop offset="0.5" stopColor="#e4e7ea" />
            <Stop offset="1" stopColor="#7d8288" />
          </LinearGradient>
          <RadialGradient id="oil" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#ecd86e" />
            <Stop offset="1" stopColor="#8d9a2c" />
          </RadialGradient>
          <RadialGradient id="smoke" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
            <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#ffb55a" stopOpacity="0.9" />
            <Stop offset="1" stopColor="#ff8a2a" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        <Rect x={0} y={0} width={W} height={H} fill="url(#bg)" />
        <Ellipse cx={150} cy={348} rx={135} ry={20} fill="#3a2616" />
        <Ellipse cx={150} cy={342} rx={125} ry={15} fill="#6b4527" />
        <Ellipse cx={150} cy={338} rx={94} ry={10} fill="#000" opacity={0.35} />

        <Path
          d="M55 130 C57 168 92 188 96 205 C98 215 70 225 66 250 L62 335
             L238 335 L234 250 C230 225 202 215 204 205 C208 188 243 168 245 130 Z"
          fill="url(#body)"
        />
        <Ellipse cx={150} cy={335} rx={88} ry={10} fill="url(#body)" />

        <Path
          d="M112 335 L112 292 C112 248 188 248 188 292 L188 335 Z"
          fill="#1c0a04"
        />
        <ACircle
          animatedProps={glowProps}
          cx={150}
          cy={295}
          r={52}
          fill="url(#glow)"
          opacity={0}
        />
        <Rect x={130} y={306} width={40} height={28} rx={5} fill="url(#cup)" />
        <Ellipse cx={150} cy={306} rx={18} ry={4} fill="#f6ead0" />
        <Rect x={149} y={297} width={2} height={10} fill="#222" />

        <GlowLeaf
          x={112}
          y={168}
          rotate={-25}
          flame={flame}
          flicker={flickerFast}
        />
        <GlowLeaf
          x={188}
          y={168}
          rotate={25}
          flame={flame}
          flicker={flickerFast}
        />

        <Ellipse cx={150} cy={130} rx={95} ry={22} fill="url(#rim)" />
        <Ellipse cx={150} cy={133} rx={82} ry={17} fill="#3d1a0a" />

        <AEllipse
          animatedProps={oilProps}
          cx={150}
          cy={OIL_TOP_Y}
          rx={78}
          ry={15.6}
          fill="url(#oil)"
        />
        <AEllipse
          animatedProps={oilHeatProps}
          cx={150}
          cy={OIL_TOP_Y}
          rx={78}
          ry={15.6}
          fill="#fff2a0"
          opacity={0}
        />
        <AEllipse
          animatedProps={heatRingProps}
          cx={150}
          cy={OIL_TOP_Y}
          rx={10}
          ry={2}
          fill="none"
          stroke="#fff6c8"
          strokeWidth={1.2}
          strokeOpacity={0}
        />
        {Array.from({ length: dropCount }, (_, i) => (
          <Drop key={i} index={i} running={running} skipIntro={skipIntro} />
        ))}

        <APath
          animatedProps={outerFlameProps}
          d={flamePath(WICK_Y, 0, 0, 0)}
          fill="#ff9a2e"
          opacity={0}
        />
        <APath
          animatedProps={innerFlameProps}
          d={flamePath(WICK_Y, 0, 0, 0)}
          fill="#ffe08a"
          opacity={0}
        />

        {Array.from({ length: 6 }, (_, k) => (
          <Puff
            key={`vapor-${k}`}
            t={loop}
            power={power}
            gain={vapor}
            index={k}
            count={6}
            speed={3}
            x0={150 + ((k % 3) - 1) * 16}
            y0={128}
            height={38}
            r0={5}
            grow={9}
            sway={8}
            maxOpacity={0.55}
          />
        ))}
        {Array.from({ length: 7 }, (_, k) => (
          <Puff
            key={`smoke-${k}`}
            t={loop}
            power={power}
            gain={smoke}
            index={k}
            count={7}
            speed={1}
            x0={150}
            y0={116}
            height={125}
            r0={10}
            grow={26}
            sway={20}
            maxOpacity={0.5}
          />
        ))}
      </Svg>
    </View>
  );
}

function Stepper({ label, value, unit, min, max, step, disabled, onChange }) {
  const isAtMin = value <= min;
  const isAtMax = value >= max;

  function change(next) {
    Haptics.selectionAsync();
    onChange(clamp(next, min, max));
  }

  return (
    <View style={styles.stepper}>
      <Text style={styles.stepLabel}>{label}</Text>
      <View style={styles.stepRow}>
        <Pressable
          accessibilityLabel={`Decrease ${label}`}
          style={[styles.stepBtn, (disabled || isAtMin) && styles.dim]}
          disabled={disabled || isAtMin}
          onPress={() => change(value - step)}
        >
          <Text style={styles.stepBtnText}>−</Text>
        </Pressable>

        <View style={styles.stepCenter}>
          <Text style={styles.stepValue}>{value}</Text>
          <Text style={styles.stepUnit}>{unit}</Text>
        </View>

        <Pressable
          accessibilityLabel={`Increase ${label}`}
          style={[styles.stepBtn, (disabled || isAtMax) && styles.dim]}
          disabled={disabled || isAtMax}
          onPress={() => change(value + step)}
        >
          <Text style={styles.stepBtnText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Timer({ suggestedDrops, initialDrops = 6, onClose }) {
  const [drops, setDrops] = useState(clamp(initialDrops, MIN_DROPS, MAX_DROPS));
  const minutes = drops * DROP_MINUTES;

  const [burn, setBurn] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [resumed, setResumed] = useState(false);
  const [lastProgress, setLastProgress] = useState(0);
  const [done, setDone] = useState(false);
  const insets = useSafeAreaInsets();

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

  useEffect(() => {
    if (!burn) return;

    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);

      if (current >= burn.endAt) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        saveJSON(ACTIVE_KEY, null);
        setLastProgress(1);
        setDone(true);
        setBurn(null);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [burn]);

  async function start() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const startAt = Date.now();
    const ids = await scheduleAlerts(minutes);
    const next = { startAt, endAt: startAt + minutes * 60_000, ids, drops };

    await saveJSON(ACTIVE_KEY, next);
    setResumed(false);
    setDone(false);
    setLastProgress(0);
    setNow(startAt);
    setBurn(next);

    const sessions = await loadJSON(SESSIONS_KEY, []);
    await saveJSON(SESSIONS_KEY, [...sessions, drops]);
  }

  async function endEarly() {
    await cancelAlerts(burn.ids);
    await saveJSON(ACTIVE_KEY, null);
    setLastProgress(
      clamp((Date.now() - burn.startAt) / (burn.endAt - burn.startAt), 0, 1),
    );
    setBurn(null);
  }

  const secondsLeft = burn
    ? Math.max(0, Math.round((burn.endAt - now) / 1000))
    : minutes * 60;
  const display = formatClock(secondsLeft);

  const progress = burn
    ? clamp((now - burn.startAt) / (burn.endAt - burn.startAt), 0, 1)
    : lastProgress;

  const introMs = resumed || !burn ? 0 : burn.drops * DROP_GAP + 520;

  let status;
  if (burn) {
    status =
      now - burn.startAt < introMs
        ? "Adding drops to the burner..."
        : "Oil vaporizing. Stay nearby and never leave the candle unattended.";
  } else if (done) {
    status =
      "Burn finished. Please make sure the candle is out before leaving the room.";
  } else {
    status =
      "Choose drops, then start. You will get a halfway check-in and an extinguish reminder.";
  }

  const dropLabel = drops === 1 ? "drop" : "drops";

  return (
    <View style={styles.screen}>
      <View style={styles.sceneWrap}>
        <BurnerScene
          fill
          running={!!burn}
          drops={burn ? burn.drops : drops}
          progress={progress}
          skipIntro={resumed}
        />

        <View
          pointerEvents="none"
          style={[styles.overlay, { paddingTop: insets.top + 12 }]}
        >
          <Text style={styles.time}>{display}</Text>
          <Text style={styles.status}>{status}</Text>
        </View>

        {onClose ? (
          <Pressable
            accessibilityLabel="Back"
            onPress={onClose}
            style={[styles.back, { top: insets.top + 8 }]}
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={[styles.panel, { paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.inputs}>
          <Stepper
            label="Drops"
            value={drops}
            unit={`${dropLabel} · ${DROP_MINUTES} min each`}
            min={MIN_DROPS}
            max={MAX_DROPS}
            step={1}
            disabled={!!burn}
            onChange={setDrops}
          />
        </View>

        {!burn && suggestedDrops ? (
          <Pressable
            onPress={() =>
              setDrops(clamp(suggestedDrops, MIN_DROPS, MAX_DROPS))
            }
          >
            <Text style={styles.hint}>
              Suggested: {suggestedDrops} drops for your room. Tap to use.
            </Text>
          </Pressable>
        ) : null}

        {burn ? (
          <Pressable style={[styles.button, styles.stop]} onPress={endEarly}>
            <Text style={styles.buttonText}>End early</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.button} onPress={start}>
            <Text style={styles.buttonText}>
              Start burn · {drops} {dropLabel} · {formatDuration(minutes)}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

export default Timer;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0b1f14" },
  sceneWrap: { flex: 1 },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    paddingHorizontal: 56,
  },
  time: {
    fontSize: 56,
    fontWeight: "700",
    color: "#fff",
    textAlign: "center",
    fontVariant: ["tabular-nums"],
    textShadowColor: "rgba(0,0,0,0.45)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  status: {
    color: "rgba(255,255,255,0.8)",
    textAlign: "center",
    lineHeight: 20,
    marginTop: 4,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  back: {
    position: "absolute",
    left: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  backText: { color: "#fff", fontSize: 28, marginTop: -3 },
  panel: {
    backgroundColor: "#f2f7f3",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  inputs: { flexDirection: "row", gap: 12, marginBottom: 12 },
  stepper: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 10,
    backgroundColor: "#fafdfa",
  },
  stepLabel: { color: COLORS.muted, fontSize: 13, textAlign: "center" },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  stepBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.green,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBtnText: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "700",
    marginTop: -2,
  },
  stepCenter: { alignItems: "center", flexShrink: 1 },
  stepValue: { fontSize: 24, fontWeight: "700", color: COLORS.green },
  stepUnit: { fontSize: 12, fontWeight: "400", color: COLORS.muted },
  dim: { opacity: 0.35 },
  hint: {
    color: COLORS.terracotta,
    textAlign: "center",
    marginBottom: 12,
    fontWeight: "600",
  },
  button: {
    backgroundColor: COLORS.green,
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
  },
  stop: { backgroundColor: COLORS.danger },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
