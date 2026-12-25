import {
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Constants from "expo-constants";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import PageView from "../src/components/PageView";
import { interfaceText } from "../src/typography";
import { useTheme } from "../src/settings/context";

const REPO_URL = "https://github.com/crazysamurai/loom";

export default function About() {
  const theme = useTheme();
  const appName = Constants.expoConfig?.name ?? "Loom";
  const appVersion = Constants.expoConfig?.version;

  function openRepository() {
    Linking.openURL(REPO_URL).catch(() => {});
  }

  return (
    <PageView>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Image
            source={require("../assets/loom-logo.png")}
            style={[styles.logo, { backgroundColor: theme.surface }]}
            resizeMode="contain"
          />
          <Text style={[styles.appName, { color: theme.title }]}>
            {appName}
          </Text>
          {appVersion ? (
            <Text style={[styles.version, { color: theme.textMuted }]}>
              {appVersion}
            </Text>
          ) : null}
        </View>

        <Text style={[styles.section, { color: theme.title }]}>
          Why I built this?
        </Text>
        <Text style={[styles.body, { color: theme.text }]}>
          Why did I build this even though I subscribe to YouTube Premium? You'd
          think after paying for a service I'd get a good experience — well,
          sadly, it doesn't work like that anymore.
        </Text>
        <Text style={[styles.body, { color: theme.text }]}>
          Sure, I don't see ads (at least direct ones) and get features like
          background play and downloading videos for offline mode, but there are
          plenty of other problems with YouTube:
        </Text>
        <View style={styles.list}>
          <Text style={[styles.listItem, { color: theme.text }]}>
            1. Being force-fed YouTube Shorts
          </Text>
          <Text style={[styles.listItem, { color: theme.text }]}>
            2. Community posts from random channels I've never heard about
          </Text>
          <Text style={[styles.listItem, { color: theme.text }]}>
            3. AI slop game recommendations — who asked for it, really?
          </Text>
          <Text style={[styles.listItem, { color: theme.text }]}>
            4. Search being completely useless because of all the Shorts
          </Text>
        </View>
        <Text style={[styles.body, { color: theme.text }]}>
          While these are quite big issues, in my opinion there's an even bigger
          one: YouTube preventing me from watching what I actually want. What do
          I mean by that? Why would YouTube do that? They want to keep me on
          their app for as long as possible, right? Well, showing me what I want
          to watch will keep me on the app — but showing me something that's
          trending will keep me on even longer. I hate this. I often found
          myself watching random stuff I don't care about, which is a huge waste
          of time.
        </Text>

        <Text style={[styles.section, { color: theme.title }]}>
          What Loom does?
        </Text>
        <Text style={[styles.body, { color: theme.text }]}>
          The home tab in YouTube doesn't really show videos from my
          subscriptions, except for a few of them. Now you'll say I should just
          open the Channels tab if I want to see subscriptions — but here's the
          thing: I have over 150 subscribed channels, so good luck finding the
          videos I want to watch. This is the problem that Loom is trying to
          solve.
        </Text>
        <Text style={[styles.body, { color: theme.text }]}>
          I've noticed that I only watch around 5–6 channels regularly, and I
          don't really care about the trending stuff. So that's what Loom does:
          it lets you add the channels you watch frequently, fetches the recent
          videos from those channels, and filters through the feed so you can
          watch what you actually want.
        </Text>

        <Text style={[styles.section, { color: theme.title }]}>Contribute</Text>
        <Text style={[styles.body, { color: theme.text }]}>
          This app is a work in progress, and you might encounter bugs and
          performance problems — but I'm working on it as much as I can. If
          you'd like to help with it, check out the GitHub repo.
        </Text>

        <Pressable onPress={openRepository} style={styles.footer} hitSlop={12}>
          <FontAwesome name="github" size={28} color={theme.textMuted} />
        </Pressable>
      </ScrollView>
    </PageView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24, paddingBottom: 100 },
  header: { alignItems: "center", marginBottom: 8 },
  logo: { width: 96, height: 96, borderRadius: 0, marginBottom: 16 },
  appName: { fontSize: 28, fontWeight: "700" },
  version: { fontSize: 14, marginTop: 4 },
  section: { ...interfaceText.label, marginTop: 20 },
  body: { fontSize: 15, lineHeight: 23, marginTop: 10 },
  list: { marginTop: 2 },
  listItem: { fontSize: 15, lineHeight: 23, marginTop: 8, paddingLeft: 4 },
  footer: { alignItems: "center", marginTop: 32, alignSelf: "center" },
});
