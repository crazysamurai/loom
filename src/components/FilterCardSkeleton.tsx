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

const DURATION_MARKS = 6;
const CHANNEL_AVATARS = 5;

export default function FilterCardSkeleton() {
  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? Colors.dark : Colors.light;

  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 1000 }), -1, true);
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <View style={[styles.skeletonCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.sliderArea}>
        <Animated.View
          style={[styles.titleLine, animatedStyle, { backgroundColor: theme.skeletonLine }]}
        />
        <Animated.View
          style={[styles.sliderTrack, animatedStyle, { backgroundColor: theme.skeletonLine }]}
        />
        <View style={styles.markRow}>
          {Array.from({ length: DURATION_MARKS }).map((_, index) => (
            <Animated.View
              key={index}
              style={[styles.mark, animatedStyle, { backgroundColor: theme.skeletonLine }]}
            />
          ))}
        </View>
      </View>

      <View style={styles.channelRow}>
        {Array.from({ length: CHANNEL_AVATARS }).map((_, index) => (
          <Animated.View
            key={index}
            style={[styles.avatar, animatedStyle, { backgroundColor: theme.skeletonAvatar }]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  skeletonCard: {
    borderWidth: 4,
    borderRadius: 12,
    minHeight: 200,
    justifyContent: "center",
    marginHorizontal: 20,
    marginVertical: 10,
  },

  sliderArea: {
    minHeight: 100,
    justifyContent: "center",
    paddingHorizontal: 20,
  },

  titleLine: {
    height: 18,
    width: 145,
    borderRadius: 4,
    marginBottom: 18,
  },

  sliderTrack: {
    height: 6,
    width: "100%",
    borderRadius: 3,
  },

  markRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
  },

  mark: {
    height: 14,
    width: 28,
    borderRadius: 4,
  },

  channelRow: {
    flexDirection: "row",
    paddingLeft: 10,
    paddingBottom: 20,
    columnGap: 10,
  },

  avatar: {
    width: 60,
    height: 60,
    borderRadius: 100,
  },
});
