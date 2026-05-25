import { Tabs } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

export default function TabLayout() {
  return (
    <GestureHandlerRootView style={{ backgroundColor: "#DDDDDD", flex: 1 }}>
      <StatusBar style="auto" />

      <SafeAreaView style={{ flex: 1 }}>
        <Tabs
          screenOptions={{
            headerShown: false,

            tabBarStyle: {
              backgroundColor: "#111",
              borderTopWidth: 0,
            },

            tabBarActiveTintColor: "#fff",

            tabBarInactiveTintColor: "#666",
          }}
        >
          <Tabs.Screen
            name="feed"
            options={{
              title: "Videos",
              tabBarIcon: () => <MaterialIcons name="play-arrow" size={24} color="white" />,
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
              tabBarIcon: () => <MaterialIcons name="subscriptions" size={24} color="white" />,
            }}
          />

          <Tabs.Screen
            name="settings"
            options={{
              title: "Settings",
              tabBarIcon: () => <MaterialIcons name="settings" size={24} color="white" />,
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
