import { Tabs } from "expo-router";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as SplashScreen from "expo-splash-screen";
import { BlurView } from "expo-blur";
import { SettingsProvider, useSettings, useTheme } from "../src/settings/context";
import { BootProvider } from "../src/boot/BootSplash";

SplashScreen.preventAutoHideAsync();

SplashScreen.setOptions({
  duration: 1000,
  fade: true,
});

export default function TabLayout() {
  return (
    <SettingsProvider>
      <BootProvider>
        <TabNavigator />
      </BootProvider>
    </SettingsProvider>
  );
}

function TabNavigator() {
  const { preferences } = useSettings();
  const theme = useTheme();

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <GestureHandlerRootView
      style={{ backgroundColor: theme.background, flex: 1 }}
    >
      <StatusBar style={preferences.theme === "dark" ? "light" : "dark"} />

      <SafeAreaView style={{ flex: 1 }}>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarStyle: {
              position: "absolute",
              bottom: 10,
              height: 55,
              marginHorizontal: 20,
              borderRadius: 25,
              borderWidth: 2,
              borderColor: theme.border,
              // backgroundColor: theme.tabBar,
              backgroundColor: theme.tabBarBlurred,
              borderTopWidth: 2,
              elevation: 10,
              shadowOpacity: 0,
            },

            tabBarActiveTintColor: theme.tabIconSelected,

            tabBarInactiveTintColor: theme.tabIconDefault,
            tabBarLabelStyle: {
              fontSize: 12,
              fontWeight: "normal",
            },
            tabBarBackground: () => (
              <BlurView
                intensity={40}
              tint={preferences.theme}
                style={{
                  flex: 1,
                  borderRadius: 25,
                  overflow: "hidden",
                }}
              />
            ),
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
              tabBarIcon: ({ color }) => (
                <MaterialIcons name="play-arrow" size={24} color={color} />
              ),
            }}
          />

          <Tabs.Screen
            name="subs"
            options={{
              title: "Channels",
              tabBarIcon: ({ color }) => (
                <MaterialIcons name="subscriptions" size={24} color={color} />
              ),
            }}
          />

          <Tabs.Screen
            name="settings"
            options={{
              title: "Settings",
              tabBarIcon: ({ color }) => (
                <MaterialIcons name="settings" size={24} color={color} />
              ),
            }}
          />

          <Tabs.Screen
            name="player"
            options={{
              href: null,
            }}
          />
          <Tabs.Screen
            name="about"
            options={{ href: null }}
          />
        </Tabs>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}
