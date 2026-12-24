import { Slider } from "react-native-awesome-slider";
import { useSharedValue } from "react-native-reanimated";
import { View, Text } from "react-native";
import { useEffect, useMemo } from "react";
import { getDurationOptions } from "../settings/preferences";
import { interfaceText } from "../typography";
import { useSettings, useTheme } from "../settings/context";

const SLIDER_HEIGHT = 6;
const MARK_SIZE = 12;

function getClosestDurationIndex(duration: number, durationOptions: number[]) {
  return durationOptions.reduce((closestIndex, option, index) => {
    const closestOption = durationOptions[closestIndex];
    return Math.abs(option - duration) < Math.abs(closestOption - duration)
      ? index
      : closestIndex;
  }, 0);
}

type Props = {
  maxDuration: number;
  setMaxDuration: (value: number) => void;
};

export default function CustomSlider({ maxDuration, setMaxDuration }: Props) {
  const theme = useTheme();
  const { preferences } = useSettings();
  const durationOptions = useMemo(
    () => getDurationOptions(preferences.maximumDuration),
    [preferences.maximumDuration],
  );

  const progress = useSharedValue(
    getClosestDurationIndex(maxDuration, durationOptions),
  );
  const minimumValue = useSharedValue(0);
  const maximumValue = useSharedValue(durationOptions.length - 1);
  const steps = durationOptions.length - 1;

  useEffect(() => {
    maximumValue.value = durationOptions.length - 1;
    progress.value = getClosestDurationIndex(maxDuration, durationOptions);
  }, [durationOptions, maxDuration, maximumValue, progress]);

  return (
    <View
      style={{
        paddingHorizontal: 20,
        // paddingTop: 10,

        // backgroundColor: "#FAFAFA",
        // borderColor: "#AAAAAA",
        // borderWidth: 1,
        // borderRadius: 0,
        // marginHorizontal: 20,
        // marginVertical: 10,
        minHeight: 100,
        justifyContent: "center",
      }}
    >
      <Text style={[interfaceText.label, { color: theme.text }]}>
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
          borderRadius: 0,
        }}
        theme={{
          minimumTrackTintColor: theme.trackMin,
          maximumTrackTintColor: theme.trackMax,
        }}
        renderThumb={() => <View style={{ width: 15, height: 22, backgroundColor: theme.accent }} />}
        renderBubble={() => null}
        onSlidingComplete={(value) => {
          const durationIndex = Math.round(value);
          const duration =
            durationOptions[durationIndex] ?? preferences.maximumDuration;

          setMaxDuration(duration);
        }}
      />

      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginBottom: 20,
        }}
      >
        {durationOptions.map((duration) => (
          <Text key={duration} style={[interfaceText.metadata, { color: theme.textMuted }]}>
            {duration}
          </Text>
        ))}
      </View>
    </View>
  );
}
