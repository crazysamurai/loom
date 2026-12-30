import { createElement, type ReactNode } from "react";
import { createRequire } from "node:module";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ThumbnailCard from "./ThumbnailCard";
import type { Video } from "../services/ytService";

const { renderToStaticMarkup } = createRequire(`${process.cwd()}/package.json`)("react-dom/server") as {
  renderToStaticMarkup: (node: ReactNode) => string;
};

const mocks = vi.hoisted(() => ({
  press: vi.fn(),
  push: vi.fn(),
}));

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
vi.mock("expo-router", () => ({
  router: { push: mocks.push },
}));
vi.mock("./GlassBackground", () => ({ default: () => null }));
vi.mock("@expo/vector-icons/MaterialIcons", () => ({
  default: ({ name }: { name: string }) => name,
}));
vi.mock("../settings/context", () => ({
  useTheme: () => ({
    border: "#333",
    text: "#fff",
    textMuted: "#aaa",
    accent: "#08777D",
  }),
}));

const video: Video = {
  id: "vid1",
  channelId: "UC1" as unknown as number,
  avatar: "avatar.jpg",
  title: "Example video",
  thumbnail: "thumb.jpg",
  publishedAt: "2026-01-01T00:00:00Z",
  publishedAtFormatted: "1 month ago",
  channelTitle: "Example Channel",
  duration: "PT4M",
  formattedDuration: "4:00",
  durationSeconds: 240,
  likeCount: "10",
  viewCount: "100",
};

beforeEach(() => vi.clearAllMocks());

describe("ThumbnailCard", () => {
  it("passes playlist context to the player when opened from a playlist", () => {
    renderToStaticMarkup(
      createElement(ThumbnailCard, {
        video,
        playlist: { id: "PL1", title: "Favorites" },
      }),
    );

    const press = mocks.press.mock.calls[0][0] as { onPress: () => void };
    press.onPress();
    expect(mocks.push).toHaveBeenCalledWith({
      pathname: "/player",
      params: {
        video: JSON.stringify(video),
        playlistId: "PL1",
        playlistTitle: "Favorites",
      },
    });
  });

  it("shows a non-pressable now playing tag for the current playlist video", () => {
    const onPress = vi.fn();
    const markup = renderToStaticMarkup(
      createElement(ThumbnailCard, {
        video,
        nowPlaying: true,
        onPress,
      }),
    );

    expect(markup).toContain("Now playing");
    expect(markup).toContain("play-arrow");
    const press = mocks.press.mock.calls[0][0] as {
      disabled: boolean;
      accessibilityState: { disabled: boolean; selected: boolean };
      onPress: () => void;
    };
    expect(press.disabled).toBe(true);
    expect(press.accessibilityState).toEqual({
      disabled: true,
      selected: true,
    });
    press.onPress();
    expect(onPress).not.toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("uses the custom onPress instead of navigating", () => {
    const onPress = vi.fn();
    renderToStaticMarkup(
      createElement(ThumbnailCard, { video, onPress }),
    );

    const press = mocks.press.mock.calls[0][0] as { onPress: () => void };
    press.onPress();
    expect(onPress).toHaveBeenCalledWith(video);
    expect(mocks.push).not.toHaveBeenCalled();
  });
});
