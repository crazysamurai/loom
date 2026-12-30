import { describe, expect, it } from "vitest";
import type { ChannelPlaylist } from "./fetchChannelPlaylistsPage";
import { mergePlaylistPages } from "./channelPlaylistList";

function playlist(id: string, title = id): ChannelPlaylist {
  return {
    id,
    title,
    cover: `${id}.jpg`,
    videoCount: "1",
    channelId: "UC1",
    channelTitle: "Channel",
  };
}

describe("mergePlaylistPages", () => {
  it("appends unseen playlists and keeps the original order", () => {
    const merged = mergePlaylistPages(
      [playlist("a"), playlist("b")],
      [playlist("c"), playlist("b", "updated")],
    );
    expect(merged.map((item) => item.id)).toEqual(["a", "b", "c"]);
    expect(merged[1].title).toBe("updated");
  });

  it("does not mutate either input list", () => {
    const current = [playlist("a")];
    const incoming = [playlist("b")];
    mergePlaylistPages(current, incoming);
    expect(current.map((item) => item.id)).toEqual(["a"]);
    expect(incoming.map((item) => item.id)).toEqual(["b"]);
  });
});
