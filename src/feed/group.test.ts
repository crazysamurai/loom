import { describe, expect, it } from "vitest";
import type { Channel } from "../storage/channels";
import type { Video } from "../services/ytService";
import { groupFeedByChannel } from "./group";

const channel = (id: number): Channel => ({
  id, name: `Channel ${id}`, handle: `@channel${id}`, subscribers: "100 Subscribers",
  image: "image", uploadsPlaylistId: "uploads",
});
const video = (id: string, channelId: number, day: number): Video => ({
  id, channelId, publishedAt: `2026-01-${String(day).padStart(2, "0")}`,
  avatar: "image", title: id, thumbnail: "thumbnail", publishedAtFormatted: "date",
  channelTitle: "channel", duration: "PT4M", formattedDuration: "4:00", durationSeconds: 240,
});

describe("groupFeedByChannel", () => {
  it("orders channels by their newest matching video and videos newest first", () => {
    const videos = [video("a", 1, 2), video("b", 2, 5), video("c", 1, 4), video("d", 2, 1)];
    const groups = groupFeedByChannel(videos, [channel(1), channel(2), channel(3)]);
    expect(groups.map((group) => group.channel.id)).toEqual([2, 1]);
    expect(groups.map((group) => group.videos.map((item) => item.id))).toEqual([["b", "d"], ["c", "a"]]);
    expect(videos.map((item) => item.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("omits channels without matching videos and stale videos from removed channels", () => {
    expect(groupFeedByChannel([video("removed", 2, 3)], [channel(1)])).toEqual([]);
    expect(groupFeedByChannel([], [channel(1)])).toEqual([]);
  });
});
