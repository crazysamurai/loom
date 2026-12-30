import { Stack } from "expo-router";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { View } from "react-native";
import {
  SettingsProvider,
  useSettings,
  useTheme,
} from "../src/settings/context";
import { BootProvider } from "../src/boot/BootSplash";
import {
  PlayerChromeProvider,
  usePlayerChrome,
} from "../src/player/PlayerChrome";
import { PlaybackProvider } from "../src/player/PlaybackProvider";
import { ChannelsProvider } from "../src/channels/ChannelsProvider";
import NativeVideoPlayer from "../src/player/NativeVideoPlayer";

SplashScreen.preventAutoHideAsync();

SplashScreen.setOptions({
  duration: 1000,
  fade: true,
});

export default function RootLayout() {
  return (
    <SettingsProvider>
      <ChannelsProvider>
        <BootProvider>
          <PlayerChromeProvider>
            <PlaybackProvider>
              <RootNavigator />
            </PlaybackProvider>
          </PlayerChromeProvider>
        </BootProvider>
      </ChannelsProvider>
    </SettingsProvider>
  );
}

function RootNavigator() {
  const { preferences } = useSettings();
  const theme = useTheme();
  const { fullscreen } = usePlayerChrome();

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <GestureHandlerRootView
      style={{ backgroundColor: theme.background, flex: 1 }}
    >
      <StatusBar
        hidden={fullscreen}
        style={preferences.theme === "dark" ? "light" : "dark"}
      />

      <SafeAreaView
        style={{ flex: 1 }}
        edges={fullscreen ? [] : ["top", "right", "bottom", "left"]}
      >
        <View style={{ flex: 1 }}>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: theme.background },
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="channel" />
            <Stack.Screen name="playlist" />
          </Stack>
          <NativeVideoPlayer />
        </View>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}
