import { createElement, type ReactNode } from "react";
import { createRequire } from "node:module";
import { beforeEach, describe, expect, it, vi } from "vitest";
import FeedBanner from "./FeedBanner";

const { renderToStaticMarkup } = createRequire(`${process.cwd()}/package.json`)(
  "react-dom/server",
) as {
  renderToStaticMarkup: (node: ReactNode) => string;
};

const mocks = vi.hoisted(() => ({ press: vi.fn() }));

vi.mock("react-native", async () => {
  const { createElement } = await import("react");
  const node = (tag: string) => ({ children }: { children?: React.ReactNode }) =>
    createElement(tag, null, children);
  return {
    View: node("div"),
    Text: node("span"),
    Pressable: (props: { children?: React.ReactNode; onPress?: () => void }) => {
      mocks.press(props);
      return createElement("button", null, props.children);
    },
    Platform: { select: () => "monospace" },
    StyleSheet: { create: (styles: unknown) => styles },
  };
});
vi.mock("@expo/vector-icons/MaterialIcons", () => ({ default: () => null }));
vi.mock("../settings/context", () => ({
  useTheme: () => ({
    text: "#fff",
    surfaceMuted: "#222",
    tabBar: "#111",
    border: "#333",
  }),
}));

beforeEach(() => vi.clearAllMocks());

describe("FeedBanner", () => {
  it("renders a tappable new-videos banner with the count", () => {
    const markup = renderToStaticMarkup(
      createElement(FeedBanner, {
        banner: "new",
        unseenCount: 2,
        onPress: () => undefined,
      }),
    );
    expect(markup).toContain("2 new videos — tap to refresh");
    const props = mocks.press.mock.calls[0][0] as {
      accessibilityRole: string;
      onPress: () => void;
    };
    expect(props.accessibilityRole).toBe("button");
    props.onPress();
  });

  it("renders the offline banner without a press action", () => {
    const markup = renderToStaticMarkup(
      createElement(FeedBanner, {
        banner: "offline",
        unseenCount: 0,
        onPress: () => undefined,
      }),
    );
    expect(markup).toContain("You&#x27;re offline");
    expect(mocks.press).not.toHaveBeenCalled();
  });

  it("renders the retry banner", () => {
    const markup = renderToStaticMarkup(
      createElement(FeedBanner, {
        banner: "error",
        unseenCount: 0,
        onPress: () => undefined,
      }),
    );
    expect(markup).toContain("Couldn&#x27;t refresh — tap to retry");
  });
});
