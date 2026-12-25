import { createElement } from "react";
import { createRequire } from "node:module";
import { expect, it, vi } from "vitest";
import Share from "./Share";
import type { Video } from "../services/ytService";

const { renderToStaticMarkup } = createRequire(`${process.cwd()}/package.json`)("react-dom/server");
const mocks = vi.hoisted(() => ({ share: vi.fn(), press: vi.fn() }));

vi.mock("react-native", () => ({
  Pressable: (props: { onPress: () => Promise<void> }) => {
    mocks.press(props.onPress);
    return null;
  },
  Text: () => null,
  StyleSheet: { create: (styles: unknown) => styles },
}));
vi.mock("../services/shareService", () => ({ shareHandler: mocks.share }));
vi.mock("@expo/vector-icons/MaterialIcons", () => ({ default: () => null }));
vi.mock("../settings/context", () => ({ useTheme: () => ({ textMuted: "gray" }) }));

it("handles a rejected share", async () => {
  const video = { id: "example" } as Video;
  mocks.share.mockRejectedValueOnce(new Error("Share unavailable"));
  renderToStaticMarkup(createElement(Share, { video }));
  const onPress = mocks.press.mock.calls[0][0] as () => Promise<void>;
  await expect(onPress()).resolves.toBeUndefined();
  expect(mocks.share).toHaveBeenCalledWith(video);
});
