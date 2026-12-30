import { createElement, type ReactNode } from "react";
import { createRequire } from "node:module";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ChannelTabs from "./ChannelTabs";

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
    Pressable: (props: { children?: React.ReactNode }) => {
      mocks.press(props);
      return createElement("button", null, props.children);
    },
    StyleSheet: { create: (styles: unknown) => styles },
    Platform: { select: () => "monospace" },
  };
});
vi.mock("../settings/context", () => ({
  useTheme: () => ({
    background: "#000",
    surfaceMuted: "#111",
    text: "#fff",
    textMuted: "#aaa",
    border: "#333",
  }),
}));

beforeEach(() => vi.clearAllMocks());

describe("ChannelTabs", () => {
  it("shows Videos active, Playlists enabled, and Posts disabled", () => {
    renderToStaticMarkup(
      createElement(ChannelTabs, {
        activeTab: "videos",
        onChange: vi.fn(),
      }),
    );

    const presses = mocks.press.mock.calls.map((call) => call[0]);
    expect(presses).toHaveLength(3);
    expect(presses[0]).toMatchObject({
      accessibilityLabel: "Videos",
      accessibilityState: { selected: true, disabled: false },
      disabled: false,
    });
    expect(presses[1]).toMatchObject({
      accessibilityLabel: "Playlists",
      accessibilityState: { selected: false, disabled: false },
      disabled: false,
    });
    expect(presses[2]).toMatchObject({
      accessibilityLabel: "Posts",
      accessibilityState: { selected: false, disabled: true },
      disabled: true,
    });
  });

  it("reports playlist tab presses and shows Playlists selected when active", () => {
    const onChange = vi.fn();
    const markup = renderToStaticMarkup(
      createElement(ChannelTabs, {
        activeTab: "playlists",
        onChange,
      }),
    );

    expect(markup).toContain("Playlists");
    const presses = mocks.press.mock.calls.map((call) => call[0]);
    expect(presses[1]).toMatchObject({
      accessibilityLabel: "Playlists",
      accessibilityState: { selected: true, disabled: false },
    });

    presses[1].onPress();
    expect(onChange).toHaveBeenCalledWith("playlists");

    presses[2].onPress();
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
