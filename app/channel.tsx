import { router, useLocalSearchParams } from "expo-router";
import ChannelScreen from "../src/channel/ChannelScreen";

export default function ChannelRoute() {
  const params = useLocalSearchParams<{
    channelId?: string | string[];
  }>();
  const channelId = Array.isArray(params.channelId)
    ? params.channelId[0]
    : params.channelId;

  return (
    <ChannelScreen
      channelId={channelId}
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
