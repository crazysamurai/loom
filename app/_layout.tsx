import { Tabs } from "expo-router";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as SplashScreen from "expo-splash-screen";
import { View } from "react-native";
import { interfaceText } from "../src/typography";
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
import NativeVideoPlayer from "../src/player/NativeVideoPlayer";
import GlassBackground from "../src/components/GlassBackground";
import { glassColor } from "../src/glassColor";

SplashScreen.preventAutoHideAsync();

SplashScreen.setOptions({
  duration: 1000,
  fade: true,
});

export default function TabLayout() {
  return (
    <SettingsProvider>
      <BootProvider>
        <PlayerChromeProvider>
          <PlaybackProvider>
            <TabNavigator />
          </PlaybackProvider>
        </PlayerChromeProvider>
      </BootProvider>
    </SettingsProvider>
  );
}

function TabNavigator() {
  const { preferences } = useSettings();
  const theme = useTheme();
  const { fullscreen } = usePlayerChrome();

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  const tabBarStyle = {
    position: "absolute" as const,
    left: 0,
    right: 0,
    bottom: 0,
    height: 58,
    borderRadius: 0,
    borderTopWidth: 1,
    borderColor: theme.border,
    backgroundColor: "transparent",
    elevation: 0,
    shadowOpacity: 0,
  };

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
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarStyle,
            tabBarBackground: () => <GlassBackground />,
            tabBarItemStyle: { borderRadius: 0 },
            tabBarActiveBackgroundColor: glassColor(theme.surfaceMuted),
            tabBarActiveTintColor: theme.tabIconSelected,

            tabBarInactiveTintColor: theme.tabIconDefault,
            tabBarLabelStyle: interfaceText.label,
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              href: null,
            }}
          />

          <Tabs.Screen
            name="feed"
            options={{
              title: "Feed",
              tabBarIcon: ({ color, focused }) => (
                <TabIcon name="play-arrow" color={color} focused={focused} />
              ),
            }}
          />

          <Tabs.Screen
            name="subs"
            options={{
              title: "Channels",
              tabBarIcon: ({ color, focused }) => (
                <TabIcon name="subscriptions" color={color} focused={focused} />
              ),
            }}
          />

          <Tabs.Screen
            name="settings"
            options={{
              title: "Settings",
              tabBarIcon: ({ color, focused }) => (
                <TabIcon name="settings" color={color} focused={focused} />
              ),
            }}
          />

          <Tabs.Screen
            name="player"
            options={{
              href: null,
              tabBarStyle: fullscreen ? { display: "none" } : {
                ...tabBarStyle,
                position: "relative",
                backgroundColor: theme.tabBar,
              },
              tabBarBackground: () => null,
            }}
          />
          <Tabs.Screen name="about" options={{ href: null }} />
        </Tabs>
        <NativeVideoPlayer />
        </View>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

function TabIcon({
  name,
  color,
  focused,
}: {
  name: React.ComponentProps<typeof MaterialIcons>["name"];
  color: string;
  focused: boolean;
}) {
  return (
    <View style={{ alignItems: "center" }}>
      <View
        style={{
          width: 20,
          height: 2,
          marginBottom: 2,
          backgroundColor: focused ? color : "transparent",
        }}
      />
      <MaterialIcons name={name} size={22} color={color} />
    </View>
  );
}
