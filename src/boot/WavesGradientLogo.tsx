import { useMemo } from "react";
import { Animated, StyleSheet, useWindowDimensions, View } from "react-native";

const frames = [
  require("../../assets/waves-gradient/frame-0.png"),
  require("../../assets/waves-gradient/frame-1.png"),
  require("../../assets/waves-gradient/frame-2.png"),
  require("../../assets/waves-gradient/frame-3.png"),
  require("../../assets/waves-gradient/frame-4.png"),
  require("../../assets/waves-gradient/frame-5.png"),
];
const sequence = [1, 2, 3, 4, 5, 0];

export default function WavesGradientLogo({ progress }: { progress: Animated.Value }) {
  const { width: screenWidth } = useWindowDimensions();
  const width = Math.min(screenWidth * 0.82, 420);
  const height = width * (340 / 1400);
  const layers = useMemo(() => sequence.map((frame, index) => ({
    frame,
    opacity: progress.interpolate({
      inputRange: [index / 6, (index + 1) / 6],
      outputRange: [0, 1],
      extrapolate: "clamp",
    }),
  })), [progress]);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width, height }}
    >
      <Animated.Image source={frames[0]} resizeMode="stretch" fadeDuration={0} style={styles.layer} />
      {layers.map(({ frame, opacity }) => (
        <Animated.Image
          key={frame}
          source={frames[frame]}
          resizeMode="stretch"
          fadeDuration={0}
          style={[styles.layer, { opacity }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
});
