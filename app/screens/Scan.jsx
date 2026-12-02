import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Svg, {
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from "react-native-svg";

const COLORS = {
  green: "#1f5c3a",
  greenDark: "#134128",
  terracotta: "#c0653a",
  background: "#f2f7f3",
  leaf: "#e3efe6",
  muted: "#5c6b60",
  text: "#222",
  danger: "#b23a3a",
  dangerBg: "#fbeaea",
  warnBg: "#fbeee6",
};

const STORAGE_KEY = "verifiedBottles";

// .env (project root):   EXPO_PUBLIC_SRNO=SN0123456
// Several serials work too, separated by commas:   EXPO_PUBLIC_SRNO=SN0123456,SN0123457
// Expo only exposes variables that start with EXPO_PUBLIC_. Restart with `npx expo start -c` after editing.
const VALID_SERIALS = (process.env.EXPO_PUBLIC_SRNO ?? "")
  .split(",")
  .map((s) => s.trim().toUpperCase())
  .filter(Boolean);

const SERIAL_FORMAT = /^SN-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

function checkSerial(raw) {
  const code = raw.trim().toUpperCase();
  if (!SERIAL_FORMAT.test(code)) return { status: "format", code };

  return VALID_SERIALS.includes(code)
    ? { status: "genuine", code }
    : { status: "unknown", code };
}

/* ------------------------------------------------------------------ */
/* Graphical bottle (amber dropper bottle with the Mos Shield label)    */
/* ------------------------------------------------------------------ */

function Bottle({ width = 110, level = 1 }) {
  // The oil sits between y = 84 and y = 208. level 1 means completely full.
  const oilTop = 208 - 124 * Math.min(Math.max(level, 0), 1);

  return (
    <Svg width={width} height={(width * 230) / 120} viewBox="0 0 120 230">
      <Defs>
        <LinearGradient id="glass" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#5a2606" />
          <Stop offset="0.35" stopColor="#b8651f" />
          <Stop offset="0.6" stopColor="#8a4410" />
          <Stop offset="1" stopColor="#4a1f04" />
        </LinearGradient>
        <LinearGradient id="oil" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#e2b24d" />
          <Stop offset="1" stopColor="#a8661a" />
        </LinearGradient>
        <LinearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#8a6414" />
          <Stop offset="0.5" stopColor="#f0cf7a" />
          <Stop offset="1" stopColor="#8a6414" />
        </LinearGradient>
        <LinearGradient id="bulb" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#0d0d0d" />
          <Stop offset="0.45" stopColor="#3a3a3a" />
          <Stop offset="1" stopColor="#0d0d0d" />
        </LinearGradient>
        <LinearGradient id="label" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#f3f9e0" />
          <Stop offset="1" stopColor="#dcebb9" />
        </LinearGradient>
      </Defs>

      <Ellipse cx={60} cy={222} rx={38} ry={5} fill="#000" opacity={0.18} />

      {/* Rubber bulb and gold collar */}
      <Path d="M50 46 L50 22 C50 4 70 4 70 22 L70 46 Z" fill="url(#bulb)" />
      <Rect
        x={54}
        y={12}
        width={3}
        height={26}
        rx={1.5}
        fill="#fff"
        opacity={0.18}
      />
      <Rect x={42} y={44} width={36} height={20} rx={3} fill="url(#gold)" />
      <Rect
        x={42}
        y={50}
        width={36}
        height={1.5}
        fill="#6b4c0e"
        opacity={0.5}
      />
      <Rect
        x={42}
        y={57}
        width={36}
        height={1.5}
        fill="#6b4c0e"
        opacity={0.5}
      />

      {/* Glass: neck and body */}
      <Rect x={47} y={64} width={26} height={12} fill="url(#glass)" />
      <Rect x={22} y={74} width={76} height={140} rx={16} fill="url(#glass)" />

      {/* Oil inside the bottle */}
      <Path
        d={`M26 ${oilTop} H94 V196 Q94 208 82 208 H38 Q26 208 26 196 Z`}
        fill="url(#oil)"
      />
      <Ellipse
        cx={60}
        cy={oilTop}
        rx={34}
        ry={3}
        fill="#f0cb6a"
        opacity={0.8}
      />

      {/* Dropper tube */}
      <Rect
        x={57}
        y={70}
        width={6}
        height={120}
        rx={3}
        fill="#fff"
        opacity={0.22}
      />

      {/* Label */}
      <Rect
        x={28}
        y={118}
        width={64}
        height={76}
        rx={7}
        fill="url(#label)"
        stroke={COLORS.green}
        strokeWidth={0.8}
      />
      <Path
        d="M60 124 L70 128 V138 C70 144 65 148 60 150 C55 148 50 144 50 138 V128 Z"
        fill={COLORS.green}
      />
      <Path
        d="M60 146 C54 142 55 134 62 131 C64 138 63 142 60 146 Z"
        fill="#cfe6b0"
      />
      <SvgText
        x={60}
        y={164}
        fontSize={10}
        fontWeight="bold"
        fill={COLORS.green}
        textAnchor="middle"
      >
        Mos Shield
      </SvgText>
      <SvgText x={60} y={173} fontSize={5.2} fill="#3f6b4a" textAnchor="middle">
        Herbal Essential Oil
      </SvgText>
      <SvgText
        x={60}
        y={185}
        fontSize={6.5}
        fontWeight="bold"
        fill={COLORS.green}
        textAnchor="middle"
      >
        20 ml
      </SvgText>

      {/* Glass reflection */}
      <Rect
        x={29}
        y={90}
        width={5}
        height={112}
        rx={2.5}
        fill="#fff"
        opacity={0.18}
      />
    </Svg>
  );
}

// Makes a newly added bottle pop into place.
function PopIn({ children, active }) {
  const scale = useRef(new Animated.Value(active ? 0.6 : 1)).current;
  const opacity = useRef(new Animated.Value(active ? 0 : 1)).current;

  useEffect(() => {
    if (!active) return;
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, [active]);

  return (
    <Animated.View style={{ opacity, transform: [{ scale }] }}>
      {children}
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

function ResultCard({ result, isNew, onAgain }) {
  const shown =
    result.code.length > 40 ? `${result.code.slice(0, 40)}...` : result.code;

  const content = {
    genuine: {
      icon: "checkmark-circle",
      color: COLORS.green,
      bg: COLORS.leaf,
      title: "Original Mos Shield product",
      text: `Serial ${shown} matches our records. ${
        isNew
          ? "The bottle has been added to My bottles below."
          : "This bottle is already in My bottles below."
      }`,
    },
    unknown: {
      icon: "close-circle",
      color: COLORS.danger,
      bg: COLORS.dangerBg,
      title: "Serial not recognised",
      text: `${shown} does not match our records. Check the label on your bottle or contact the seller.`,
    },
    format: {
      icon: "help-circle",
      color: COLORS.terracotta,
      bg: COLORS.warnBg,
      title: "Not a Mos Shield code",
      text: "This QR code does not look like a Mos Shield serial number. A serial starts with SN0.",
    },
  }[result.status];

  return (
    <View style={[styles.result, { backgroundColor: content.bg }]}>
      <Ionicons name={content.icon} size={44} color={content.color} />
      <Text style={[styles.resultTitle, { color: content.color }]}>
        {content.title}
      </Text>
      <Text style={styles.resultText}>{content.text}</Text>
      <Pressable
        style={[styles.button, { backgroundColor: content.color }]}
        onPress={onAgain}
      >
        <Ionicons name="qr-code" size={18} color="#fff" />
        <Text style={styles.buttonText}>Scan another bottle</Text>
      </Pressable>
    </View>
  );
}

function Scan() {
  const [permission, requestPermission] = useCameraPermissions();
  const [result, setResult] = useState(null);
  const [isNew, setIsNew] = useState(false);
  const [bottles, setBottles] = useState([]);
  const [latest, setLatest] = useState(null);
  const locked = useRef(false); // the camera can report one QR code many times
  console.log(process.env.EXPO_PUBLIC_SRNO);
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => raw && setBottles(JSON.parse(raw)))
      .catch(() => {});
  }, []);

  function saveBottles(next) {
    setBottles(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }

  function handleScan({ data }) {
    console.log("Scanned:", data);
    if (locked.current) return;
    locked.current = true;

    const res = checkSerial(data);
    setResult(res);

    if (res.status === "genuine") {
      const exists = bottles.some((b) => b.serial === res.code);
      setIsNew(!exists);
      setLatest(res.code);
      if (!exists) {
        saveBottles([{ serial: res.code, addedAt: Date.now() }, ...bottles]);
      }
    }
  }

  function scanAgain() {
    locked.current = false;
    setResult(null);
    setLatest(null);
  }

  function removeBottle(serial) {
    Alert.alert(
      "Remove this bottle?",
      `${serial} will be removed from your list.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () =>
            saveBottles(bottles.filter((b) => b.serial !== serial)),
        },
      ],
    );
  }

  function renderScanner() {
    if (!permission) return <View style={styles.cameraBox} />;

    if (!permission.granted) {
      return (
        <View style={styles.permission}>
          <Ionicons name="camera" size={40} color={COLORS.green} />
          <Text style={styles.permissionText}>
            Allow the camera to scan the QR code on your Mos Shield bottle.
          </Text>
          <Pressable
            style={styles.button}
            onPress={
              permission.canAskAgain
                ? requestPermission
                : () => Linking.openSettings()
            }
          >
            <Text style={styles.buttonText}>
              {permission.canAskAgain ? "Allow camera" : "Open settings"}
            </Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.cameraBox}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          onBarcodeScanned={handleScan}
        />
        <View pointerEvents="none" style={styles.frameWrap}>
          <View style={styles.frame} />
          <Text style={styles.frameHint}>Point the camera at the QR code</Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {__DEV__ && VALID_SERIALS.length === 0 ? (
        <Text style={styles.devNote}>
          Dev note: EXPO_PUBLIC_SRNO is not set. Add it to .env, then restart
          with npx expo start -c.
        </Text>
      ) : null}

      {result ? (
        <ResultCard result={result} isNew={isNew} onAgain={scanAgain} />
      ) : (
        renderScanner()
      )}

      <Text style={styles.sectionTitle}>My bottles</Text>

      {bottles.length === 0 ? (
        <Text style={styles.empty}>
          Bottles you verify will appear here, full and ready to use.
        </Text>
      ) : (
        <View style={styles.shelf}>
          {bottles.map((b) => (
            <View key={b.serial} style={styles.bottleCard}>
              <PopIn active={b.serial === latest && isNew}>
                <Bottle width={96} level={1} />
              </PopIn>
              <Text style={styles.bottleName}>Mos Shield</Text>
              <Text style={styles.bottleMeta}>20 ml · Full</Text>
              <Text style={styles.bottleSerial}>{b.serial}</Text>
              <View style={styles.badge}>
                <Ionicons
                  name="checkmark-circle"
                  size={14}
                  color={COLORS.green}
                />
                <Text style={styles.badgeText}>Original</Text>
              </View>
              <Pressable onPress={() => removeBottle(b.serial)} hitSlop={8}>
                <Text style={styles.remove}>Remove</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

export default Scan;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, paddingBottom: 40 },

  devNote: {
    backgroundColor: COLORS.warnBg,
    color: COLORS.text,
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
    lineHeight: 18,
    fontSize: 13,
  },

  cameraBox: {
    height: 340,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: COLORS.greenDark,
  },
  frameWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  frame: {
    width: 210,
    height: 210,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.85)",
  },
  frameHint: {
    color: "#fff",
    marginTop: 16,
    fontWeight: "600",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowRadius: 4,
  },

  permission: {
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    gap: 12,
  },
  permissionText: { textAlign: "center", color: COLORS.text, lineHeight: 22 },

  result: {
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    gap: 8,
  },
  resultTitle: { fontSize: 22, fontWeight: "800", textAlign: "center" },
  resultText: { textAlign: "center", color: COLORS.text, lineHeight: 22 },

  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.green,
    paddingVertical: 13,
    paddingHorizontal: 22,
    borderRadius: 14,
    marginTop: 8,
  },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 15 },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.green,
    marginTop: 28,
    marginBottom: 12,
  },
  empty: { color: COLORS.muted, lineHeight: 20 },

  shelf: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  bottleCard: {
    flexBasis: "47%",
    flexGrow: 1,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  bottleName: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.green,
    marginTop: 8,
  },
  bottleMeta: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  bottleSerial: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 4,
    letterSpacing: 0.5,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.leaf,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginTop: 8,
  },
  badgeText: { fontSize: 12, fontWeight: "700", color: COLORS.green },
  remove: { fontSize: 12, color: COLORS.danger, marginTop: 10 },
});
