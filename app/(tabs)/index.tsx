import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { loadChannels } from "../../src/storage/channels";
import { useBoot } from "../../src/boot/BootSplash";

export default function Index() {
  const { finishBoot } = useBoot();
  const [hasChannels, setHasChannels] = useState<boolean | null>(null);

  useEffect(() => {
    async function checkChannels() {
      try {
        const channels = await loadChannels();
        setHasChannels(channels.length > 0);
      } catch (err) {
        console.log(err);
        setHasChannels(false);
      }
    }
    checkChannels();
  }, []);

  useEffect(() => {
    if (hasChannels !== null) {
      finishBoot();
    }
  }, [hasChannels, finishBoot]);

  if (hasChannels === null) return null;

  return <Redirect href={hasChannels ? "/feed" : "/subs"} />;
}
