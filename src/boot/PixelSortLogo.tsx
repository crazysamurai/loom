import { memo, useMemo } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { PIXEL_COLORS, PIXEL_ROWS } from "./pixelLogo";
import { createPixelSort, type Pixel } from "./pixelSort";

const CELL = 5;
const pixels = createPixelSort();
const WIDTH = PIXEL_ROWS[0].length * CELL;
const HEIGHT = PIXEL_ROWS.length * CELL;

const PixelSquare = memo(function PixelSquare({
  pixel,
  progress,
}: {
  pixel: Pixel;
  progress: Animated.Value;
}) {
  const { row, column, color, targetRow, targetColumn } = pixel;
  const motion = useMemo(() => ({
    transform: [
      { translateX: progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, (targetColumn - column) * CELL],
      }) },
      { translateY: progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, (targetRow - row) * CELL],
      }) },
    ],
  }), [progress, column, row, targetColumn, targetRow]);

  return (
    <Animated.View
      style={[
        styles.pixel,
        {
          left: column * CELL,
          top: row * CELL,
          backgroundColor: PIXEL_COLORS[color],
        },
        motion,
      ]}
    />
  );
});

export default function PixelSortLogo({ progress }: { progress: Animated.Value }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.logo}
    >
      {pixels.map((pixel) => (
        <PixelSquare
          key={`${pixel.row},${pixel.column}`}
          pixel={pixel}
          progress={progress}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { width: WIDTH, height: HEIGHT },
  pixel: {
    position: "absolute",
    width: CELL - 0.65,
    height: CELL - 0.65,
  },
});
