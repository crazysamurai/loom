import { createElement, type ReactNode } from "react";
import { createRequire } from "node:module";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ChannelMembershipButton from "./ChannelMembershipButton";
import type { Channel } from "../storage/channels";

const { renderToStaticMarkup } = createRequire(`${process.cwd()}/package.json`)("react-dom/server") as {
  renderToStaticMarkup: (node: ReactNode) => string;
};

const mocks = vi.hoisted(() => ({
  press: vi.fn(),
  channels: [] as Channel[],
  loaded: true,
  maximumChannels: 3,
  addChannelFromDetails: vi.fn(),
  removeChannel: vi.fn(),
}));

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
  };
});
vi.mock("@expo/vector-icons/MaterialIcons", () => ({ default: () => null }));
vi.mock("../channels/ChannelsProvider", () => ({
  useChannels: () => ({
    channels: mocks.channels,
    loaded: mocks.loaded,
    addChannelFromDetails: mocks.addChannelFromDetails,
    removeChannel: mocks.removeChannel,
  }),
}));
vi.mock("../settings/context", () => ({
  useTheme: () => ({
    tabBar: "#000",
    surfaceMuted: "#111",
    text: "#fff",
    textMuted: "#aaa",
    border: "#333",
    error: "#f00",
  }),
  useSettings: () => ({
    preferences: { maximumChannels: mocks.maximumChannels },
  }),
}));

const details = {
  id: "UC123",
  name: "Example",
  handle: "@example",
  subscribers: "1500",
  videoCount: "12",
  viewCount: "9000",
  image: "avatar.jpg",
  banner: "banner.jpg",
  uploadsPlaylistId: "UU123",
};

function channel(id: string): Channel {
  return {
    id: id as unknown as number,
    name: "Example",
    handle: "@example",
    subscribers: "1.5K Subscribers",
    image: "avatar.jpg",
    uploadsPlaylistId: "UU123",
  };
}

beforeEach(() => {
  mocks.press.mockClear();
  mocks.channels = [];
  mocks.loaded = true;
  mocks.maximumChannels = 3;
});

describe("ChannelMembershipButton", () => {
  it("shows an enabled Add channel button when the channel is not saved", () => {
    mocks.channels = [channel("UC1")];
    const markup = renderToStaticMarkup(
      createElement(ChannelMembershipButton, { details }),
    );

    expect(markup).toContain("Add channel");
    expect(markup).not.toContain("Channel limit reached");
    expect(mocks.press.mock.calls[0][0]).toMatchObject({
      accessibilityLabel: "Add channel",
      accessibilityState: { disabled: false },
      disabled: false,
    });
  });

  it("switches to an enabled Remove channel button once the channel is saved, even at the limit", () => {
    mocks.channels = [channel("UC1"), channel("UC123"), channel("UC3")];
    const markup = renderToStaticMarkup(
      createElement(ChannelMembershipButton, { details }),
    );

    expect(markup).toContain("Remove channel");
    expect(markup).not.toContain("Add channel");
    expect(mocks.press.mock.calls[0][0]).toMatchObject({
      accessibilityLabel: "Remove channel",
      accessibilityState: { disabled: false },
      disabled: false,
    });
  });

  it("disables Add channel and explains the limit when the list is full", () => {
    mocks.channels = [channel("UC1"), channel("UC2"), channel("UC3")];
    const markup = renderToStaticMarkup(
      createElement(ChannelMembershipButton, { details }),
    );

    expect(markup).toContain("Add channel");
    expect(markup).toContain("Channel limit reached");
    expect(mocks.press.mock.calls[0][0]).toMatchObject({
      accessibilityLabel: "Add channel",
      accessibilityState: { disabled: true },
      disabled: true,
    });
  });

  it("waits for saved channels before enabling the button", () => {
    mocks.loaded = false;
    renderToStaticMarkup(
      createElement(ChannelMembershipButton, { details }),
    );

    expect(mocks.press.mock.calls[0][0]).toMatchObject({
      disabled: true,
      accessibilityState: { disabled: true },
    });
  });
});
