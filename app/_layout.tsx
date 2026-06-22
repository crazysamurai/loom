import { Tabs } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as SplashScreen from "expo-splash-screen";
import { Colors } from "../src/colors";
import { useColorScheme } from "react-native";
import { BlurView } from "expo-blur";

SplashScreen.preventAutoHideAsync();

SplashScreen.setOptions({
  duration: 1000,
  fade: true,
});

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? Colors.dark : Colors.light;

  return (
    <GestureHandlerRootView
      style={{ backgroundColor: theme.background, flex: 1 }}
    >
      <StatusBar style="auto" />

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
                tint={colorScheme === "dark" ? "dark" : "light"}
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
              title: "Videos",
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
              href: null,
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
        </Tabs>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}
