import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import * as SplashScreen from "expo-splash-screen";
import { loadChannels } from "../src/storage/channels";

export default function Index() {
  const [hasChannels, setHasChannels] = useState<boolean | null>(null);

  useEffect(() => {
    async function checkChannels() {
      const channels = await loadChannels();
      setHasChannels(channels.length > 0);
    }
    checkChannels();
  }, []);

  useEffect(() => {
    if (hasChannels !== null) {
      setTimeout(() => SplashScreen.hideAsync(), 300);
    }
  }, [hasChannels]);

  if (hasChannels === null) return null;

  return <Redirect href={hasChannels ? "/feed" : "/subs"} />;
}
