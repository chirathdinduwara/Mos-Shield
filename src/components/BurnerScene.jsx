import { useEffect } from 'react';
import { View } from 'react-native';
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
} from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const AEllipse = Animated.createAnimatedComponent(Ellipse);
const ACircle = Animated.createAnimatedComponent(Circle);
const APath = Animated.createAnimatedComponent(Path);

// Everything is drawn in a 300 x 380 coordinate space and scaled to fit.
const W = 300;
const H = 380;
const OIL_TOP_Y = 134; // oil surface when the bowl is full
const WICK_Y = 298; // where the flame sits
const DROP_GAP = 300; // ms between drops
const MAX_DROPS = 10;

const LEAF = 'M0 -14 C12 -8 12 8 0 14 C-12 8 -12 -8 0 -14 Z';

// Oil gets lower and narrower as the burn progresses (p goes 0 to 1).
function oilShape(p) {
  'worklet';
  const lower = 0.8 * p;
  const rx = 78 - lower * 32;
  return { cy: OIL_TOP_Y + lower * 16, rx, ry: rx * 0.2 };
}

function flamePath(base, h, s, tilt) {
  'worklet';
  return (
    `M150 ${base} ` +
    `C${150 - 10 * s} ${base - 6} ${150 - 7 * s} ${base - h * 0.55} ${150 + tilt} ${base - h} ` +
    `C${150 + 7 * s} ${base - h * 0.55} ${150 + 10 * s} ${base - 6} 150 ${base} Z`
  );
}

// One soft puff of smoke or vapor that rises, grows and fades, then loops.
function Puff({ t, power, gain, k, n, speed, x0, y0, height, r0, grow, sway, maxOpacity }) {
  const props = useAnimatedProps(() => {
    const p = (t.value * speed + k / n) % 1;
    return {
      cx: x0 + Math.sin(p * 6.283 + k * 1.7) * sway * p,
      cy: y0 - p * height,
      r: r0 + p * grow,
      opacity: gain.value * power.value * Math.sin(p * Math.PI) * maxOpacity,
    };
  });
  return <ACircle animatedProps={props} cx={x0} cy={y0} r={r0} fill="url(#smoke)" opacity={0} />;
}

// One oil drop that falls into the bowl and sends out a ripple.
function Drop({ i, running, skipIntro }) {
  const fall = useSharedValue(0);
  const ripple = useSharedValue(0);
  const dx = ((i % 3) - 1) * 14;

  useEffect(() => {
    if (running && !skipIntro) {
      fall.value = 0;
      ripple.value = 0;
      fall.value = withDelay(
        i * DROP_GAP,
        withTiming(1, { duration: 520, easing: Easing.in(Easing.quad) })
      );
      ripple.value = withDelay(i * DROP_GAP + 520, withTiming(1, { duration: 800 }));
    } else {
      // Not running: hidden. Resumed burn: already finished.
      fall.value = running ? 1 : 0;
      ripple.value = running ? 1 : 0;
    }
  }, [running, skipIntro, i]);

  const dropProps = useAnimatedProps(() => ({
    cy: 28 + fall.value * (OIL_TOP_Y - 28),
    opacity: fall.value > 0 && fall.value < 1 ? 1 : 0,
  }));

  const ringProps = useAnimatedProps(() => {
    const rx = 4 + ripple.value * 30;
    return {
      rx,
      ry: rx * 0.2,
      strokeOpacity: ripple.value > 0 && ripple.value < 1 ? (1 - ripple.value) * 0.8 : 0,
    };
  });

  return (
    <>
      <AEllipse animatedProps={dropProps} cx={150 + dx} cy={28} rx={3.5} ry={5.5} fill="#e9c84a" opacity={0} />
      <AEllipse
        animatedProps={ringProps}
        cx={150 + dx}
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

// A leaf-shaped cut-out in the burner that glows when the candle is lit.
function GlowLeaf({ x, y, rotate, flame, f1 }) {
  const props = useAnimatedProps(() => ({
    opacity: Math.min(flame.value, 1) * (0.35 + 0.35 * f1.value),
  }));
  return (
    <G transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <Path d={LEAF} fill="#2a0f05" opacity={0.85} />
      <APath animatedProps={props} d={LEAF} fill="#ffb35a" opacity={0} />
    </G>
  );
}

export default function BurnerScene({ running, drops, progress, skipIntro = false, style }) {
  const dropCount = Math.min(Math.max(Math.round(drops) || 0, 0), MAX_DROPS);
  const introMs = skipIntro ? 0 : dropCount * DROP_GAP + 520;

  const t = useSharedValue(0); // slow loop that drives smoke and vapor
  const f1 = useSharedValue(0); // fast flicker
  const f2 = useSharedValue(0); // slower, different-speed flicker so it never looks mechanical
  const flame = useSharedValue(0);
  const smoke = useSharedValue(0);
  const vapor = useSharedValue(0);
  const power = useSharedValue(0.7); // more drops means a stronger scent cloud
  const prog = useSharedValue(0);

  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.linear }), -1, false);
    f1.value = withRepeat(withTiming(1, { duration: 340, easing: Easing.inOut(Easing.quad) }), -1, true);
    f2.value = withRepeat(withTiming(1, { duration: 530, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, []);

  useEffect(() => {
    power.value = withTiming(0.55 + (0.45 * Math.min(dropCount, 8)) / 8, { duration: 600 });
  }, [dropCount]);

  useEffect(() => {
    prog.value = withTiming(Math.min(Math.max(progress || 0, 0), 1), { duration: 900 });
  }, [progress]);

  // Sequence: drops fall, candle lights, oil starts to vaporize, smoke rises.
  useEffect(() => {
    if (running) {
      flame.value = withDelay(introMs, withSpring(1, { damping: 9, stiffness: 80 }));
      vapor.value = withDelay(introMs + 200, withTiming(1, { duration: 1500 }));
      smoke.value = withDelay(introMs + 600, withTiming(1, { duration: 2200 }));
    } else {
      flame.value = withTiming(0, { duration: 350 });
      vapor.value = withTiming(0, { duration: 1500 });
      smoke.value = withTiming(0, { duration: 3000 });
    }
  }, [running, introMs]);

  const oilProps = useAnimatedProps(() => {
    const g = oilShape(prog.value);
    return { cy: g.cy, rx: g.rx, ry: g.ry };
  });

  const oilHeatProps = useAnimatedProps(() => {
    const g = oilShape(prog.value);
    return {
      cy: g.cy,
      rx: g.rx,
      ry: g.ry,
      opacity: Math.min(flame.value, 1) * (0.12 + 0.2 * f1.value),
    };
  });

  const heatRingProps = useAnimatedProps(() => {
    const p = (t.value * 3) % 1;
    const g = oilShape(prog.value);
    const rx = g.rx * (0.15 + 0.85 * p);
    return { cy: g.cy, rx, ry: rx * 0.2, strokeOpacity: vapor.value * (1 - p) * 0.5 };
  });

  const glowProps = useAnimatedProps(() => ({
    opacity: Math.min(flame.value, 1) * (0.7 + 0.3 * f1.value),
  }));

  const outerFlameProps = useAnimatedProps(() => {
    const a = flame.value;
    const h = 36 * a * (0.88 + 0.2 * f1.value);
    const s = a * (0.92 + 0.1 * f2.value);
    const tilt = (f2.value - 0.5) * 5 * a;
    return { d: flamePath(WICK_Y, h, s, tilt), opacity: Math.min(a, 1) };
  });

  const innerFlameProps = useAnimatedProps(() => {
    const a = flame.value;
    const h = 20 * a * (0.88 + 0.2 * f1.value);
    const s = a * 0.55 * (0.92 + 0.1 * f2.value);
    const tilt = (f2.value - 0.5) * 3 * a;
    return { d: flamePath(WICK_Y, h, s, tilt), opacity: Math.min(a, 1) };
  });

  return (
    <View style={[{ width: '100%', maxWidth: 360, alignSelf: 'center', aspectRatio: W / H, borderRadius: 20, overflow: 'hidden' }, style]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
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

        {/* Night backdrop and table */}
        <Rect x={0} y={0} width={W} height={H} fill="url(#bg)" />
        <Ellipse cx={150} cy={348} rx={135} ry={20} fill="#3a2616" />
        <Ellipse cx={150} cy={342} rx={125} ry={15} fill="#6b4527" />
        <Ellipse cx={150} cy={338} rx={94} ry={10} fill="#000" opacity={0.35} />

        {/* Burner body: horizontal gradient gives the rounded, 3D feel */}
        <Path
          d="M55 130 C57 168 92 188 96 205 C98 215 70 225 66 250 L62 335
             L238 335 L234 250 C230 225 202 215 204 205 C208 188 243 168 245 130 Z"
          fill="url(#body)"
        />
        <Ellipse cx={150} cy={335} rx={88} ry={10} fill="url(#body)" />

        {/* Candle chamber */}
        <Path d="M112 335 L112 292 C112 248 188 248 188 292 L188 335 Z" fill="#1c0a04" />
        <ACircle animatedProps={glowProps} cx={150} cy={295} r={52} fill="url(#glow)" opacity={0} />
        <Rect x={130} y={306} width={40} height={28} rx={5} fill="url(#cup)" />
        <Ellipse cx={150} cy={306} rx={18} ry={4} fill="#f6ead0" />
        <Rect x={149} y={297} width={2} height={10} fill="#222" />

        {/* Leaf cut-outs that glow with the candle */}
        <GlowLeaf x={112} y={168} rotate={-25} flame={flame} f1={f1} />
        <GlowLeaf x={188} y={168} rotate={25} flame={flame} f1={f1} />

        {/* Bowl rim and interior */}
        <Ellipse cx={150} cy={130} rx={95} ry={22} fill="url(#rim)" />
        <Ellipse cx={150} cy={133} rx={82} ry={17} fill="#3d1a0a" />

        {/* Oil, its warm sheen, the heat ring, and falling drops */}
        <AEllipse animatedProps={oilProps} cx={150} cy={OIL_TOP_Y} rx={78} ry={15.6} fill="url(#oil)" />
        <AEllipse animatedProps={oilHeatProps} cx={150} cy={OIL_TOP_Y} rx={78} ry={15.6} fill="#fff2a0" opacity={0} />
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
          <Drop key={i} i={i} running={running} skipIntro={skipIntro} />
        ))}

        {/* Flame */}
        <APath animatedProps={outerFlameProps} d={flamePath(WICK_Y, 0, 0, 0)} fill="#ff9a2e" opacity={0} />
        <APath animatedProps={innerFlameProps} d={flamePath(WICK_Y, 0, 0, 0)} fill="#ffe08a" opacity={0} />

        {/* Vapor lifting off the oil, then the larger smoke above it */}
        {Array.from({ length: 6 }, (_, k) => (
          <Puff
            key={`v${k}`}
            t={t}
            power={power}
            gain={vapor}
            k={k}
            n={6}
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
            key={`s${k}`}
            t={t}
            power={power}
            gain={smoke}
            k={k}
            n={7}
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
