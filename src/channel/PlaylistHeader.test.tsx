import { createElement, type ReactNode } from "react";
import { createRequire } from "node:module";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PlaylistHeader from "./PlaylistHeader";

const { renderToStaticMarkup } = createRequire(`${process.cwd()}/package.json`)("react-dom/server") as {
  renderToStaticMarkup: (node: ReactNode) => string;
};

const mocks = vi.hoisted(() => ({ press: vi.fn(), images: [] as unknown[] }));

vi.mock("react-native", async () => {
  const { createElement } = await import("react");
  const node = (tag: string) => ({ children }: { children?: React.ReactNode }) => createElement(tag, null, children);
  return {
    View: node("div"),
    Text: node("span"),
    Image: (props: unknown) => {
      mocks.images.push(props);
      return createElement("img");
    },
    Pressable: (props: { children?: React.ReactNode }) => {
      mocks.press(props);
      return createElement("button", null, props.children);
    },
    StyleSheet: { create: (styles: unknown) => styles },
    Platform: { select: () => "monospace" },
  };
});
vi.mock("@expo/vector-icons/MaterialIcons", () => ({
  default: ({ name }: { name: string }) => name,
}));
vi.mock("../settings/context", () => ({
  useThemePreference: () => "light",
  useTheme: () => ({
    background: "#000",
    surfaceMuted: "#111",
    tabBar: "#000",
    text: "#fff",
    textMuted: "#aaa",
    border: "#333",
  }),
}));

const playlist = {
  id: "PL123",
  title: "Watch later",
  cover: "cover.jpg",
  videoCount: "1234",
  channelId: "UC123",
  channelName: "Example Channel",
  channelHandle: "@example",
  channelImage: "avatar.jpg",
};

beforeEach(() => {
  mocks.press.mockClear();
  mocks.images = [];
});

describe("PlaylistHeader", () => {
  it("renders cover banner, avatar, playlist name, channel handle, video count and back button", () => {
    const markup = renderToStaticMarkup(
      createElement(PlaylistHeader, { playlist, onBack: vi.fn() }),
    );

    expect(markup).toContain("Watch later");
    expect(markup).toContain("@example");
    expect(markup).toContain("1.2K");
    expect(markup).toContain("video-library");
    expect(mocks.images).toHaveLength(3);
    expect(mocks.images[0]).toMatchObject({
      source: { uri: "cover.jpg" },
      resizeMode: "cover",
    });
    expect(mocks.images[1]).toMatchObject({ resizeMode: "stretch" });
    expect(mocks.images[2]).toMatchObject({ source: { uri: "avatar.jpg" } });
  });

  it("calls onBack and shows placeholders for missing cover and count", () => {
    const onBack = vi.fn();
    const markup = renderToStaticMarkup(
      createElement(PlaylistHeader, {
        playlist: {
          ...playlist,
          cover: "",
          channelImage: "",
          channelHandle: "",
          videoCount: "",
        },
        onBack,
      }),
    );

    expect(markup).toContain("Example Channel");
    expect(markup).toContain("--");
    expect(mocks.images).toHaveLength(1);
    const back = mocks.press.mock.calls[0][0] as {
      accessibilityLabel: string;
      onPress: () => void;
    };
    expect(back.accessibilityLabel).toBe("Go back");
    back.onPress();
    expect(onBack).toHaveBeenCalledOnce();
  });
});
