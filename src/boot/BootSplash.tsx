import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleSheet,
} from "react-native";
import { useThemePreference } from "../settings/context";
import WavesGradientLogo from "./WavesGradientLogo";

type BootValue = {
  finishBoot: () => void;
};

const BootContext = createContext<BootValue | null>(null);

export function BootProvider({ children }: { children: ReactNode }) {
  const [booted, setBooted] = useState(false);
  const finishBoot = useCallback(() => setBooted(true), []);

  return (
    <BootContext.Provider value={{ finishBoot }}>
      {children}
      <ThemedSplash booted={booted} />
    </BootContext.Provider>
  );
}

export function useBoot() {
  const value = useContext(BootContext);
  if (!value) throw new Error("useBoot must be used inside BootProvider");
  return value;
}

function ThemedSplash({ booted }: { booted: boolean }) {
  const theme = useThemePreference();
  const opacity = useRef(new Animated.Value(1)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const [animationDone, setAnimationDone] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    let animation: Animated.CompositeAnimation | undefined;
    let readyTimer: ReturnType<typeof setTimeout> | undefined;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (reduced) => {
        if (!active) return;
        if (reduced) {
          setAnimationDone(true);
          return;
        }
        const timing = Animated.timing(progress, {
          toValue: 1,
          duration: 2200,
          easing: Easing.linear,
          useNativeDriver: Platform.OS !== "web",
          isInteraction: false,
        });
        animation = Animated.loop(timing);
        animation.start();
        readyTimer = setTimeout(() => { if (active) setAnimationDone(true); }, 850);
      },
      () => {
        if (active) setAnimationDone(true);
      },
    );
    return () => {
      active = false;
      if (readyTimer) clearTimeout(readyTimer);
      animation?.stop();
    };
  }, [progress, visible]);

  useEffect(() => {
    if (!booted || !animationDone) return;
    const animation = Animated.timing(opacity, {
      toValue: 0,
      duration: 350,
      useNativeDriver: Platform.OS !== "web",
      isInteraction: false,
    });
    animation.start(({ finished }) => {
      if (finished) setVisible(false);
    });
    return () => animation.stop();
  }, [booted, animationDone, opacity]);

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFillObject,
        {
          backgroundColor: theme === "dark" ? "#000000" : "#BDD2D5",
          opacity,
          alignItems: "center",
          justifyContent: "center",
        },
      ]}
    >
      <WavesGradientLogo progress={progress} />
    </Animated.View>
  );
}
