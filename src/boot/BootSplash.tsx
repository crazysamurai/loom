import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet } from "react-native";
import { useTheme } from "../settings/context";
import PixelAssembleLogo from "./PixelAssembleLogo";
import PixelSortLogo from "./PixelSortLogo";

// Choose "sort" or "assemble".
const SPLASH_ANIMATION: "sort" | "assemble" = "assemble";
const splashAnimations = {
  sort: { Logo: PixelSortLogo, easing: Easing.bezier(0.42, 0, 0.22, 1) },
  assemble: { Logo: PixelAssembleLogo, easing: Easing.linear },
};
const { Logo, easing } = splashAnimations[SPLASH_ANIMATION];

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
  const theme = useTheme();
  const opacity = useRef(new Animated.Value(1)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const [animationDone, setAnimationDone] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let active = true;
    let animation: Animated.CompositeAnimation | undefined;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (reduced) => {
        if (!active) return;
        if (reduced) {
          setAnimationDone(true);
          return;
        }
        animation = Animated.timing(progress, {
          toValue: 1,
          delay: 180,
          duration: 1050,
          easing,
          useNativeDriver: Platform.OS !== "web",
          isInteraction: false,
        });
        animation.start(({ finished }) => {
          if (active && finished) setAnimationDone(true);
        });
      },
      () => { if (active) setAnimationDone(true); },
    );
    return () => {
      active = false;
      animation?.stop();
    };
  }, [progress]);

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
        { backgroundColor: theme.background, opacity, alignItems: "center", justifyContent: "center" },
      ]}
    >
      <Logo progress={progress} />
    </Animated.View>
  );
}
