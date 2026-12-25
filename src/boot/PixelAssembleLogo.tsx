import { memo, useMemo } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { PIXEL_COLORS, PIXEL_ROWS } from "./pixelLogo";

const CELL = 5;
const BAND_HEIGHT = 3;
const DIRECTIONS = [
  [-34, -22],
  [34, -22],
  [-34, 22],
  [34, 22],
] as const;

type Tile = { row: number; column: number; color: number };
const bands = Array.from(
  { length: Math.ceil(PIXEL_ROWS.length / BAND_HEIGHT) },
  () => DIRECTIONS.map(() => [] as Tile[]),
);
PIXEL_ROWS.forEach((line, row) => {
  Array.from(line).forEach((color, column) => {
    if (color === ".") return;
    const direction = (row * 7 + column * 3 + Math.floor(column / 3)) % DIRECTIONS.length;
    bands[Math.floor(row / BAND_HEIGHT)][direction].push({ row, column, color: Number(color) });
  });
});

const AssembleGroup = memo(function AssembleGroup({
  band,
  direction,
  progress,
}: {
  band: number;
  direction: number;
  progress: Animated.Value;
}) {
  const motion = useMemo(() => {
    const start = 0.02 + (band / (bands.length - 1)) * 0.28 + direction * 0.01;
    const end = start + 0.62;
    const [x, y] = DIRECTIONS[direction];
    const offset = (distance: number) => progress.interpolate({
      inputRange: [0, start, start + 0.36, end, 1],
      outputRange: [distance, distance, distance * 0.18, 0, 0],
    });
    return {
      transform: [{ translateX: offset(x) }, { translateY: offset(y) }],
      opacity: progress.interpolate({
        inputRange: [0, start, start + 0.22, 1],
        outputRange: [0, 0, 1, 1],
      }),
    };
  }, [band, direction, progress]);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, motion]}>
      {bands[band][direction].map(({ row, column, color }) => (
        <View
          key={`${row},${column}`}
          style={[
            styles.pixel,
            { left: column * CELL, top: row * CELL, backgroundColor: PIXEL_COLORS[color] },
          ]}
        />
      ))}
    </Animated.View>
  );
});

export default function PixelAssembleLogo({ progress }: { progress: Animated.Value }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.logo}
    >
      {bands.map((groups, band) =>
        groups.map((tiles, direction) => tiles.length > 0 && (
          <AssembleGroup
            key={`${band},${direction}`}
            band={band}
            direction={direction}
            progress={progress}
          />
        )),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { width: PIXEL_ROWS[0].length * CELL, height: PIXEL_ROWS.length * CELL },
  pixel: { position: "absolute", width: CELL - 0.65, height: CELL - 0.65 },
});
