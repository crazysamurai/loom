import { router, useLocalSearchParams } from "expo-router";
import PlaylistScreen from "../src/channel/PlaylistScreen";

export default function PlaylistRoute() {
  const params = useLocalSearchParams<{
    playlistId?: string | string[];
  }>();
  const playlistId = Array.isArray(params.playlistId)
    ? params.playlistId[0]
    : params.playlistId;

  return (
    <PlaylistScreen
      playlistId={playlistId}
      onBack={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace("/feed");
        }
      }}
    />
  );
}
