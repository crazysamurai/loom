import { View } from "react-native";
import YoutubePlayer from "react-native-youtube-iframe";
import { useLocalSearchParams } from "expo-router";
import * as ScreenOrientation from "expo-screen-orientation";

export default function Player() {
  const { videoId } = useLocalSearchParams();

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        backgroundColor: "#000",
      }}
    >
      <YoutubePlayer
        height={280}
        play={true}
        videoId={videoId as string}
        initialPlayerParams={{
          autoplay: true,
          controls: true,
          mute: true,
        }}
        onFullScreenChange={async (isFullscreen: boolean) => {
          if (isFullscreen) {
            await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
          } else {
            await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
          }
        }}
      />
    </View>
  );
}
