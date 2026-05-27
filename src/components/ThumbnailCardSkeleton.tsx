import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useEffect } from "react";
import { Colors } from "../colors";
import { useColorScheme } from "react-native";

export default function ThumbnailCardSkeleton() {
  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? Colors.dark : Colors.light;

  const opacity = useSharedValue(0.45); //animated value

  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 1000 }), -1, true);
  }, [opacity]); //animates opacity value from 1 to 0.45 to 1

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <View
      style={[styles.skeletonCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
    >
      <Animated.View
        style={[
          styles.skeletonThumbnail,
          animatedStyle,
          { backgroundColor: theme.skeletonThumbnail },
        ]}
      />

      <View style={styles.skeletonAbout}>
        <Animated.View
          style={[styles.skeletonAvatar, animatedStyle, { backgroundColor: theme.skeletonAvatar }]}
        />

        <View style={styles.skeletonMetadata}>
          <Animated.View
            style={[styles.skeletonTitle, animatedStyle, { backgroundColor: theme.skeletonLine }]}
          />
          <Animated.View
            style={[styles.skeletonLine, animatedStyle, { backgroundColor: theme.skeletonLine }]}
          />
          <Animated.View
            style={[
              styles.skeletonLineShort,
              animatedStyle,
              { backgroundColor: theme.skeletonLine },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  skeletonCard: {
    borderWidth: 4,
    borderRadius: 12,
    marginHorizontal: 20,
    marginVertical: 10,
    minHeight: 340,
    alignItems: "center",
  },

  skeletonThumbnail: {
    width: "98%",
    aspectRatio: 16 / 9,
    marginTop: 5,
    borderRadius: 6,
  },

  skeletonAbout: {
    height: 100,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
  },

  skeletonAvatar: {
    width: 60,
    height: 60,
    borderRadius: 100,
    marginHorizontal: 10,
  },

  skeletonMetadata: {
    height: 80,
    width: "72%",
    justifyContent: "center",
    rowGap: 8,
  },

  skeletonTitle: {
    height: 18,
    width: "90%",
    borderRadius: 4,
  },

  skeletonLine: {
    height: 14,
    width: "60%",
    borderRadius: 4,
  },

  skeletonLineShort: {
    height: 14,
    width: "40%",
    borderRadius: 4,
  },
});
