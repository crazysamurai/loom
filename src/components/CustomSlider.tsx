import { Slider } from "react-native-awesome-slider";
import { useSharedValue } from "react-native-reanimated";
import { View, Text } from "react-native";
import { useEffect } from "react";
import { Colors } from "../colors";
import { useColorScheme } from "react-native";

const MAX_DURATION = 90;
const DURATION_OPTIONS = [10, 20, 30, 45, 60, MAX_DURATION];
const SLIDER_COLOR = "#FAFAFA";
const SLIDER_HEIGHT = 6;
const MARK_SIZE = 12;

function getClosestDurationIndex(duration: number) {
  return DURATION_OPTIONS.reduce((closestIndex, option, index) => {
    const closestOption = DURATION_OPTIONS[closestIndex];
    return Math.abs(option - duration) < Math.abs(closestOption - duration) ? index : closestIndex;
  }, 0);
}

type Props = {
  maxDuration: number;
  setMaxDuration: (value: number) => void;
};

export default function CustomSlider({ maxDuration, setMaxDuration }: Props) {
  //theme
  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? Colors.dark : Colors.light;

  const progress = useSharedValue(getClosestDurationIndex(maxDuration));
  const minimumValue = useSharedValue(0);
  const maximumValue = useSharedValue(DURATION_OPTIONS.length - 1);
  const steps = DURATION_OPTIONS.length - 1;

  useEffect(() => {
    progress.value = getClosestDurationIndex(maxDuration);
  }, [maxDuration, progress]);

  return (
    <View
      style={{
        paddingHorizontal: 20,
        // paddingTop: 10,

        // backgroundColor: "#FAFAFA",
        // borderColor: "#AAAAAA",
        // borderWidth: 4,
        // borderRadius: 12,
        // marginHorizontal: 20,
        // marginVertical: 10,
        minHeight: 100,
        justifyContent: "center",
      }}
    >
      <Text style={{ color: theme.text, fontSize: 16 }}>
        {/* {maxDuration === MAX_DURATION ? "Any duration" : `Under ${maxDuration} minutes`} */}
        Under {maxDuration} minutes
      </Text>

      <Slider
        style={{ width: "100%", height: 40 }}
        minimumValue={minimumValue}
        maximumValue={maximumValue}
        progress={progress}
        steps={steps}
        forceSnapToStep
        sliderHeight={SLIDER_HEIGHT}
        markWidth={MARK_SIZE}
        markStyle={{
          backgroundColor: theme.trackMin,
          height: MARK_SIZE,
          borderRadius: 2,
          transform: [{ rotate: "45deg" }],
        }}
        theme={{
          minimumTrackTintColor: theme.trackMin,
          maximumTrackTintColor: theme.trackMax,
        }}
        renderBubble={() => null}
        onSlidingComplete={(value) => {
          const durationIndex = Math.round(value);
          const duration = DURATION_OPTIONS[durationIndex] ?? MAX_DURATION;

          setMaxDuration(duration);
        }}
      />

      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 20 }}>
        {DURATION_OPTIONS.map((duration) => (
          <Text key={duration} style={{ color: theme.textMuted, fontSize: 14 }}>
            {duration}
          </Text>
        ))}
      </View>
    </View>
  );
}
