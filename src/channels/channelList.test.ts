import { describe, expect, it } from "vitest";
import type { ChannelDetails } from "../channel/fetchChannelDetails";
import type { Channel } from "../storage/channels";
import {
  addChannelToList,
  channelFromDetails,
  channelMembershipAction,
  removeChannelFromList,
} from "./channelList";

function details(overrides: Partial<ChannelDetails> = {}): ChannelDetails {
  return {
    id: "UC123",
    name: "Example",
    handle: "@example",
    subscribers: "1500",
    videoCount: "12",
    viewCount: "9000",
    image: "avatar.jpg",
    banner: "banner.jpg",
    uploadsPlaylistId: "UU123",
    ...overrides,
  };
}

function channel(id: string, handle: string): Channel {
  return {
    id: id as unknown as number,
    name: `Channel ${id}`,
    handle,
    subscribers: "10 Subscribers",
    image: "avatar.jpg",
    uploadsPlaylistId: `UU-${id}`,
  };
}

describe("channelFromDetails", () => {
  it("creates the saved channel shape from channel details", () => {
    expect(channelFromDetails(details({ handle: "example" }))).toEqual({
      id: "UC123",
      name: "Example",
      handle: "@example",
      subscribers: "1.5K Subscribers",
      image: "avatar.jpg",
      uploadsPlaylistId: "UU123",
    });
  });

  it("keeps an already-prefixed handle and handles missing statistics", () => {
    const result = channelFromDetails(
      details({ handle: "@Example", subscribers: "" }),
    );
    expect(result.handle).toBe("@Example");
    expect(result.subscribers).toBe("");
  });
});

describe("addChannelToList", () => {
  it("adds a new channel while below the limit", () => {
    const result = addChannelToList(
      [channel("1", "@one")],
      channel("2", "@two"),
      2,
    );
    expect(result.status).toBe("added");
    expect(result.channels.map((item) => item.id)).toEqual(["1", "2"]);
  });

  it("rejects duplicates by ID or handle", () => {
    const existing = [channel("1", "@one")];
    expect(addChannelToList(existing, channel("1", "@other"), 5).status).toBe(
      "duplicate",
    );
    expect(addChannelToList(existing, channel("2", "@ONE"), 5).status).toBe(
      "duplicate",
    );
  });

  it("rejects additions at the channel limit with the existing message", () => {
    const result = addChannelToList(
      [channel("1", "@one")],
      channel("2", "@two"),
      1,
    );
    expect(result).toMatchObject({
      status: "limit",
      message: "Maximum 1 channels allowed",
    });
    expect(result.channels).toHaveLength(1);
  });
});

describe("removeChannelFromList", () => {
  it("removes by ID without changing the input list", () => {
    const current = [channel("1", "@one"), channel("2", "@two")];
    const next = removeChannelFromList(current, "1");
    expect(next.map((item) => item.id)).toEqual(["2"]);
    expect(current).toHaveLength(2);
  });
});

describe("channelMembershipAction", () => {
  it("offers Add channel when the channel is not saved and below the limit", () => {
    expect(channelMembershipAction(false, 2, 5)).toEqual({
      label: "Add channel",
      disabled: false,
      helper: "",
    });
  });

  it("offers an enabled Remove channel even when the limit is full", () => {
    expect(channelMembershipAction(true, 5, 5)).toEqual({
      label: "Remove channel",
      disabled: false,
      helper: "",
    });
  });

  it("disables Add channel with a reason at the limit", () => {
    expect(channelMembershipAction(false, 5, 5)).toEqual({
      label: "Add channel",
      disabled: true,
      helper: "Channel limit reached",
    });
  });
});
