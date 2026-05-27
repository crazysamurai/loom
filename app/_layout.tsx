import { Tabs } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { Colors } from "../src/colors";
import { useColorScheme } from "react-native";

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? Colors.dark : Colors.light;
  // console.log(colorScheme);

  return (
    <GestureHandlerRootView style={{ backgroundColor: theme.background, flex: 1 }}>
      <StatusBar style="auto" />

      <SafeAreaView style={{ flex: 1 }}>
        <Tabs
          screenOptions={{
            headerShown: false,

            tabBarStyle: {
              backgroundColor: theme.tabBar,
              borderTopWidth: 0,
            },

            tabBarActiveTintColor: theme.tabIconSelected,

            tabBarInactiveTintColor: theme.tabIconDefault,
            tabBarLabelStyle: {
              fontSize: 12,
              fontWeight: "normal",
            },
          }}
        >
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
            name="index"
            options={{
              href: null,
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
              tabBarIcon: ({ color }) => <MaterialIcons name="settings" size={24} color={color} />,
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
