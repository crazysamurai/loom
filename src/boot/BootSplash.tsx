import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Animated, Image, StyleSheet } from "react-native";
import { useTheme } from "../settings/context";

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
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!booted) return;
    const animation = Animated.timing(opacity, {
      toValue: 0,
      duration: 350,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished) setVisible(false);
    });
    return () => animation.stop();
  }, [booted, opacity]);

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFillObject,
        { backgroundColor: theme.background, opacity },
      ]}
    >
      <Image
        source={require("../../assets/loom-splash.png")}
        style={styles.logo}
        resizeMode="contain"
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  logo: { width: 240, height: 240, alignSelf: "center", marginTop: "30%" },
});
