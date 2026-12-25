import { Image, StyleSheet, View, useWindowDimensions, type ViewProps } from "react-native";
import { useTheme, useThemePreference } from "../settings/context";
import lightFade from "../../assets/pixel-fade-light.png";
import darkFade from "../../assets/pixel-fade-dark.png";

const fades = {
  light: lightFade,
  dark: darkFade,
};
const TILE_WIDTH = 384;
// Match the source aspect ratio so each 6 × 6 pixel stays square.
const TILE_HEIGHT = 768;

export default function PageView({ style, children, ...props }: ViewProps) {
  const theme = useTheme();
  const preference = useThemePreference();
  const { width } = useWindowDimensions();

  return (
    <View style={[styles.page, { backgroundColor: theme.background }, style]} {...props}>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.background}
      >
        {Array.from({ length: Math.ceil(width / TILE_WIDTH) }, (_, index) => (
          <Image
            key={index}
            source={fades[preference]}
            style={[styles.tile, index % 2 === 1 && styles.mirrored]}
            resizeMode="stretch"
          />
        ))}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  background: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
    alignItems: "flex-end",
    overflow: "hidden",
  },
  tile: { width: TILE_WIDTH, height: TILE_HEIGHT },
  mirrored: { transform: [{ scaleX: -1 }] },
});
