import { createElement, type ReactNode } from "react";
import { createRequire } from "node:module";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ChannelFeedSection from "./ChannelFeedSection";
import type { Channel } from "../storage/channels";
import type { Video } from "../services/ytService";

const { renderToStaticMarkup } = createRequire(`${process.cwd()}/package.json`)("react-dom/server") as {
  renderToStaticMarkup: (node: ReactNode) => string;
};

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  scroll: vi.fn(),
  press: vi.fn(),
}));

vi.mock("expo-blur", () => ({ BlurView: "BlurView" }));
vi.mock("react-native", async () => {
  const { createElement } = await import("react");
  const node = (tag: string) => ({ children }: { children?: React.ReactNode }) => createElement(tag, null, children);
  return {
    View: node("div"), Text: node("span"), Image: () => null,
    Pressable: (props: { children?: React.ReactNode }) => {
      mocks.press(props);
      return createElement("button", null, props.children);
    },
    ScrollView: (props: { children?: React.ReactNode }) => {
      mocks.scroll(props);
      return createElement("div", null, props.children);
    },
    StyleSheet: { create: (styles: unknown) => styles },
    Platform: { select: () => "monospace" },
    useWindowDimensions: () => ({ width: 400, height: 800 }),
  };
});
vi.mock("expo-router", () => ({ router: { push: mocks.push } }));
vi.mock("@expo/vector-icons/MaterialIcons", () => ({ default: () => null }));
vi.mock("../settings/context", () => ({
  useThemePreference: () => "light",
  useTheme: () => ({ text: "text", textMuted: "muted", surface: "surface", surfaceMuted: "mutedSurface", border: "border" }),
}));

const channel: Channel = {
  id: 1, name: "Example", handle: "@example", subscribers: "100 Subscribers",
  image: "avatar", uploadsPlaylistId: "uploads",
};
const video = (id: string): Video => ({
  id, channelId: 1, avatar: "avatar", title: `Video ${id}`, thumbnail: "thumbnail",
  publishedAt: "2026-01-01", publishedAtFormatted: "Yesterday", channelTitle: "Example",
  duration: "PT4M", formattedDuration: "4:00", durationSeconds: 240,
});

function renderSection(currentChannel = channel, offsets = new Map<number, number>()) {
  return renderToStaticMarkup(createElement(ChannelFeedSection, {
    group: { channel: currentChannel, videos: [video("first"), video("second")] }, offsets,
  }));
}

beforeEach(() => vi.clearAllMocks());

describe("ChannelFeedSection", () => {
  it("shows channel metadata and opens the channel from the header and View all", () => {
    const markup = renderSection();
    expect(markup).toContain("Example");
    expect(markup).toContain("@example");
    expect(markup).toContain("100 Subscribers");
    expect(markup.indexOf("Video first")).toBeLessThan(markup.indexOf("Video second"));
    expect(markup.indexOf("Video second")).toBeLessThan(markup.indexOf("View all"));
    expect(mocks.scroll.mock.calls[0][0]).toMatchObject({ horizontal: true, showsHorizontalScrollIndicator: false });

    const header = mocks.press.mock.calls[0][0] as {
      accessibilityLabel: string;
      disabled?: boolean;
      onPress: () => void;
    };
    expect(header.accessibilityLabel).toBe("Open Example");
    expect(header.disabled).toBeUndefined();
    header.onPress();
    expect(mocks.push).toHaveBeenCalledWith({
      pathname: "/channel",
      params: { channelId: "1" },
    });

    const viewAll = mocks.press.mock.calls.at(-1)?.[0] as {
      accessibilityLabel: string;
      disabled?: boolean;
      onPress: () => void;
    };
    expect(viewAll.accessibilityLabel).toBe("View all videos from Example");
    expect(viewAll.disabled).toBeUndefined();
    viewAll.onPress();
    expect(mocks.push).toHaveBeenCalledTimes(2);
    expect(mocks.push).toHaveBeenLastCalledWith({
      pathname: "/channel",
      params: { channelId: "1" },
    });
  });

  it("hides unavailable metadata and preserves video playback navigation", () => {
    const markup = renderSection({ ...channel, handle: "", subscribers: "" });
    expect(markup).not.toContain("@example");
    expect(markup).not.toContain("Subscribers");
    const card = mocks.press.mock.calls[1][0] as { onPress: () => void };
    card.onPress();
    expect(mocks.push).toHaveBeenCalledWith({ pathname: "/player", params: { video: JSON.stringify(video("first")) } });
  });

  it("records swipe offsets and waits for content layout before accepting restored offsets", () => {
    const offsets = new Map<number, number>();
    renderSection(channel, offsets);
    const first = mocks.scroll.mock.calls[0][0] as { onScroll: (event: unknown) => void };
    first.onScroll({ nativeEvent: { contentOffset: { x: 240 } } });
    expect(offsets.get(1)).toBe(240);

    renderSection(channel, offsets);
    const remounted = mocks.scroll.mock.calls[1][0] as {
      onScroll: (event: unknown) => void; onContentSizeChange: () => void;
    };
    remounted.onScroll({ nativeEvent: { contentOffset: { x: 0 } } });
    expect(offsets.get(1)).toBe(240);
    remounted.onContentSizeChange();
    remounted.onScroll({ nativeEvent: { contentOffset: { x: 260 } } });
    expect(offsets.get(1)).toBe(260);
  });
});
