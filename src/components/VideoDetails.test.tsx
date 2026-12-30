import { createElement, type ReactNode } from "react";
import { createRequire } from "node:module";
import { beforeEach, describe, expect, it, vi } from "vitest";
import VideoDetails from "./VideoDetails";
import type { Video } from "../services/ytService";

const { renderToStaticMarkup } = createRequire(`${process.cwd()}/package.json`)("react-dom/server") as {
  renderToStaticMarkup: (node: ReactNode) => string;
};

const mocks = vi.hoisted(() => ({ press: vi.fn(), push: vi.fn() }));

vi.mock("react-native", async () => {
  const { createElement } = await import("react");
  const node = (tag: string) => ({ children }: { children?: React.ReactNode }) => createElement(tag, null, children);
  return {
    View: node("div"),
    Text: node("span"),
    Image: () => null,
    Pressable: (props: { children?: React.ReactNode }) => {
      mocks.press(props);
      return createElement("button", null, props.children);
    },
    StyleSheet: { create: (styles: unknown) => styles },
  };
});
vi.mock("expo-router", () => ({ router: { push: mocks.push } }));
vi.mock("@expo/vector-icons/MaterialIcons", () => ({ default: () => null }));
vi.mock("./Share", () => ({ default: () => null }));
vi.mock("../settings/context", () => ({
  useTheme: () => ({ text: "#fff", textMuted: "#aaa", border: "#333" }),
}));

const video: Video = {
  id: "video-1",
  channelId: "UC123" as unknown as number,
  avatar: "avatar.jpg",
  title: "Example video",
  thumbnail: "thumbnail.jpg",
  publishedAt: "2026-01-01T00:00:00Z",
  publishedAtFormatted: "Yesterday",
  channelTitle: "Example Channel",
  channelHandle: "@example",
  duration: "PT4M",
  formattedDuration: "4:00",
  durationSeconds: 240,
  likeCount: "10",
  viewCount: "100",
};

beforeEach(() => {
  mocks.press.mockClear();
  mocks.push.mockClear();
});

describe("VideoDetails channel entry", () => {
  it("opens the channel page when the player avatar is pressed", () => {
    renderToStaticMarkup(createElement(VideoDetails, { video }));

    const avatar = mocks.press.mock.calls[0][0] as {
      accessibilityLabel: string;
      onPress: () => void;
    };
    expect(avatar.accessibilityLabel).toBe("Open Example Channel channel");
    avatar.onPress();

    expect(mocks.push).toHaveBeenCalledWith({
      pathname: "/channel",
      params: { channelId: "UC123" },
    });
  });

  it("does not render a channel press target when there is no avatar", () => {
    renderToStaticMarkup(
      createElement(VideoDetails, { video: { ...video, avatar: "" } }),
    );
    expect(mocks.press).not.toHaveBeenCalled();
  });
});
