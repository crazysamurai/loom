import { createElement, type ReactNode } from "react";
import { createRequire } from "node:module";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PlaylistCard from "./PlaylistCard";
import type { ChannelPlaylist } from "./fetchChannelPlaylistsPage";

const { renderToStaticMarkup } = createRequire(`${process.cwd()}/package.json`)("react-dom/server") as {
  renderToStaticMarkup: (node: ReactNode) => string;
};

const mocks = vi.hoisted(() => ({ press: vi.fn() }));

vi.mock("react-native", async () => {
  const { createElement } = await import("react");
  const node = (tag: string) => ({ children }: { children?: React.ReactNode }) => createElement(tag, null, children);
  return {
    View: node("div"),
    Text: node("span"),
    Image: node("img"),
    Pressable: (props: { children?: React.ReactNode }) => {
      mocks.press(props);
      return createElement("button", null, props.children);
    },
    StyleSheet: { create: (styles: unknown) => styles },
    Platform: { select: () => "monospace" },
  };
});
vi.mock("../components/GlassBackground", () => ({ default: () => null }));
vi.mock("../settings/context", () => ({
  useTheme: () => ({
    surfaceMuted: "#111",
    text: "#fff",
    textMuted: "#aaa",
    border: "#333",
  }),
}));

const base: ChannelPlaylist = {
  id: "PL1",
  title: "Favorites",
  cover: "cover.jpg",
  videoCount: "12",
  channelId: "UC1",
  channelTitle: "Channel",
};

beforeEach(() => vi.clearAllMocks());

describe("PlaylistCard", () => {
  it("renders the cover, title, video count and opens the playlist", () => {
    const onPress = vi.fn();
    const markup = renderToStaticMarkup(
      createElement(PlaylistCard, { playlist: base, onPress }),
    );

    expect(markup).toContain("Favorites");
    expect(markup).toContain("12 videos");
    const press = mocks.press.mock.calls[0][0] as {
      accessibilityLabel: string;
      onPress: () => void;
    };
    expect(press.accessibilityLabel).toBe("Open Favorites");
    press.onPress();
    expect(onPress).toHaveBeenCalledOnce();
  });

  it("pluralizes counts and formats large counts", () => {
    const one = renderToStaticMarkup(
      createElement(PlaylistCard, {
        playlist: { ...base, videoCount: "1" },
        onPress: vi.fn(),
      }),
    );
    expect(one).toContain("1 video");

    const large = renderToStaticMarkup(
      createElement(PlaylistCard, {
        playlist: { ...base, videoCount: "1234" },
        onPress: vi.fn(),
      }),
    );
    expect(large).toContain("1.2K videos");

    const missing = renderToStaticMarkup(
      createElement(PlaylistCard, {
        playlist: { ...base, title: "", videoCount: "" },
        onPress: vi.fn(),
      }),
    );
    expect(missing).toContain("Untitled playlist");
    expect(missing).toContain("--");
  });
});
