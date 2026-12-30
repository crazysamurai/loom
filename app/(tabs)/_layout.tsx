import { Tabs } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { View } from "react-native";
import { interfaceText } from "../../src/typography";
import { useSettings, useTheme } from "../../src/settings/context";
import { usePlayerChrome } from "../../src/player/PlayerChrome";
import GlassBackground from "../../src/components/GlassBackground";
import { glassColor } from "../../src/glassColor";

export default function TabsLayout() {
  const { preferences } = useSettings();
  const theme = useTheme();
  const { fullscreen } = usePlayerChrome();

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
          tabBarStyle: fullscreen
            ? { display: "none" }
            : {
                ...tabBarStyle,
                position: "relative",
                backgroundColor: theme.tabBar,
              },
          tabBarBackground: () => null,
        }}
      />
      <Tabs.Screen name="about" options={{ href: null }} />
    </Tabs>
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
