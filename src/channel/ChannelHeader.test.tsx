import { createElement, type ReactNode } from "react";
import { createRequire } from "node:module";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ChannelHeader from "./ChannelHeader";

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

const channel = {
  id: "UC123",
  name: "Example Channel",
  handle: "@example",
  subscribers: "1500",
  videoCount: "42",
  viewCount: "123456",
  image: "avatar.jpg",
  banner: "banner.jpg",
  uploadsPlaylistId: "UU123",
};

beforeEach(() => {
  mocks.press.mockClear();
  mocks.images = [];
});

describe("ChannelHeader", () => {
  it("renders banner and avatar images, channel identity, stats icons and membership content", () => {
    const markup = renderToStaticMarkup(
      createElement(ChannelHeader, { channel, onBack: vi.fn() }, "Membership"),
    );

    expect(markup).toContain("Example Channel");
    expect(markup).toContain("@example");
    expect(markup).toContain("1.5K");
    expect(markup).toContain("42");
    expect(markup).toContain("123.5K");
    expect(markup).toContain("groups");
    expect(markup).toContain("video-library");
    expect(markup).toContain("visibility");
    expect(markup).toContain("Membership");
    expect(mocks.images).toHaveLength(3);
    expect(mocks.images[0]).toMatchObject({
      source: { uri: "banner.jpg" },
      resizeMode: "cover",
    });
    expect(mocks.images[1]).toMatchObject({ resizeMode: "stretch" });
    expect(mocks.images[2]).toMatchObject({ source: { uri: "avatar.jpg" } });
  });

  it("calls onBack from the back button and shows placeholders for missing stats", () => {
    const onBack = vi.fn();
    const markup = renderToStaticMarkup(
      createElement(ChannelHeader, {
        channel: {
          ...channel,
          subscribers: "",
          videoCount: "",
          viewCount: "",
          banner: "",
          image: "",
        },
        onBack,
      }),
    );

    expect(markup.match(/--/g)).toHaveLength(3);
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
