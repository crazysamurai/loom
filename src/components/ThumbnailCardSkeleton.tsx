import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useEffect } from "react";
import { useTheme } from "../settings/context";

export default function ThumbnailCardSkeleton() {
  const theme = useTheme();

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
    borderWidth: 1,
    borderRadius: 0,
    marginHorizontal: 20,
    marginVertical: 10,
    overflow: "hidden",
  },

  skeletonThumbnail: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 0,
  },

  skeletonAbout: {
    minHeight: 84,
    paddingVertical: 10,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
  },

  skeletonAvatar: {
    width: 44,
    height: 44,
    borderRadius: 0,
    marginHorizontal: 10,
  },

  skeletonMetadata: {
    flex: 1,
    marginRight: 12,
    justifyContent: "center",
    rowGap: 8,
  },

  skeletonTitle: {
    height: 18,
    width: "90%",
    borderRadius: 0,
  },

  skeletonLine: {
    height: 14,
    width: "60%",
    borderRadius: 0,
  },

  skeletonLineShort: {
    height: 14,
    width: "40%",
    borderRadius: 0,
  },
});
