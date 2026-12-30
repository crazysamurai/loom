import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import FeedFilters from "./FeedFilters";
import CustomSlider from "./CustomSlider";
import ChannelFilter from "./ChannelFilter";

vi.mock("expo-blur", () => ({ BlurView: "BlurView" }));
vi.mock("react-native", () => ({
  Pressable: "Pressable",
  Image: "Image",
  Text: "Text",
  View: "View",
  StyleSheet: { create: (styles: unknown) => styles },
  Platform: { select: () => "monospace" },
}));
vi.mock("@expo/vector-icons/MaterialIcons", () => ({ default: "Icon" }));
const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("expo-router", () => ({ useRouter: () => ({ push }) }));
vi.mock("../settings/context", () => ({
  useTheme: () => ({
    border: "border",
    surface: "surface",
    surfaceMuted: "muted",
    text: "text",
  }),
}));
vi.mock("./CustomSlider", () => ({ default: "Slider" }));
vi.mock("./ChannelFilter", () => ({ default: "Channels" }));

function elements(node: ReactNode): ReactElement<Record<string, any>>[] {
  const result: ReactElement<Record<string, any>>[] = [];
  Children.forEach(node, (child) => {
    if (isValidElement<Record<string, any>>(child)) {
      result.push(child, ...elements(child.props.children));
    }
  });
  return result;
}

describe("FeedFilters", () => {
  it("links the waves logo to the About page", () => {
    const header = elements(FeedFilters({
      open: false,
      onToggle: vi.fn(),
      maxDuration: 20,
      setMaxDuration: vi.fn(),
      channels: [],
      selectedChannelId: null,
      setSelectedChannelId: vi.fn(),
    }));
    const logo = header.find((element) => element.props.accessibilityLabel === "About waves")!;
    logo.props.onPress();
    expect(push).toHaveBeenCalledWith("/about");
  });

  it("hides the card until opened and preserves the filter controls and callbacks", () => {
    const onToggle = vi.fn();
    const setMaxDuration = vi.fn();
    const setSelectedChannelId = vi.fn();
    const channels = [{ id: 1, name: "Channel", image: "image", handle: "channel", subscribers: "100", uploadsPlaylistId: "uploads" }];
    const props = { onToggle, maxDuration: 20, setMaxDuration, channels, selectedChannelId: 1, setSelectedChannelId };

    const closed = elements(FeedFilters({ ...props, open: false }));
    const button = closed.find((element) => element.props.accessibilityLabel === "Filters")!;
    expect(button.props.accessibilityState).toEqual({ expanded: false });
    expect(closed.some((element) => element.type === CustomSlider || element.type === ChannelFilter)).toBe(false);
    button.props.onPress();
    expect(onToggle).toHaveBeenCalledOnce();

    const open = elements(FeedFilters({ ...props, open: true }));
    const openButton = open.find((element) => element.props.accessibilityLabel === "Filters")!;
    expect(openButton.props.accessibilityState).toEqual({ expanded: true });
    expect(open.find((element) => element.type === CustomSlider)?.props).toMatchObject({ maxDuration: 20, setMaxDuration });
    expect(open.find((element) => element.type === ChannelFilter)?.props).toMatchObject({ channels, selectedChannelId: 1, setSelectedChannelId });
    openButton.props.onPress();
    expect(onToggle).toHaveBeenCalledTimes(2);
  });
});
