import { createElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import StartupScreen from "./StartupScreen";

const { renderToStaticMarkup } = require("react-dom/server") as {
  renderToStaticMarkup(element: ReactElement): string;
};

const captured = vi.hoisted(() => ({ button: null as Record<string, any> | null }));

vi.mock("react-native", () => ({
  View: ({ children }: { children: ReactNode }) => createElement("div", null, children),
  Text: ({ children }: { children: ReactNode }) => createElement("span", null, children),
  Pressable: (props: Record<string, any>) => {
    captured.button = props;
    return createElement("button", { disabled: props.disabled }, props.children);
  },
  ActivityIndicator: () => createElement("progress"),
  StyleSheet: { create: (styles: unknown) => styles },
}));
vi.mock("expo-splash-screen", () => ({ hideAsync: vi.fn().mockResolvedValue(undefined) }));

describe("startup error screen", () => {
  it("offers a retry action after a failure", () => {
    const onRetry = vi.fn();
    const markup = renderToStaticMarkup(<StartupScreen theme="dark" retrying={false} onRetry={onRetry} />);

    expect(markup).toContain("Couldn’t load settings");
    expect(markup).toContain("Retry");
    expect(captured.button?.accessibilityState).toEqual({ disabled: false, busy: false });
    captured.button?.onPress();
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("disables retry and shows progress while loading", () => {
    const markup = renderToStaticMarkup(<StartupScreen theme="light" retrying onRetry={vi.fn()} />);

    expect(captured.button?.disabled).toBe(true);
    expect(captured.button?.accessibilityState).toEqual({ disabled: true, busy: true });
    expect(markup).toContain("<progress");
  });
});
