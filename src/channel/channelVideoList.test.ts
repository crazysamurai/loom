import { describe, expect, it } from "vitest";
import type { Video } from "../services/ytService";
import {
  mergePlaylistVideoPages,
  mergeVideoPages,
} from "./channelVideoList";

function video(id: string, publishedAt: string): Video {
  return {
    id,
    channelId: "UC1" as unknown as number,
    avatar: "avatar",
    title: id,
    thumbnail: "thumbnail",
    publishedAt,
    publishedAtFormatted: "date",
    channelTitle: "Channel",
    duration: "PT4M",
    formattedDuration: "4:00",
    durationSeconds: 240,
  };
}

describe("mergeVideoPages", () => {
  it("appends unseen videos and keeps the whole list newest first", () => {
    const merged = mergeVideoPages(
      [video("b", "2026-02-01T00:00:00Z"), video("a", "2026-01-01T00:00:00Z")],
      [video("d", "2026-04-01T00:00:00Z"), video("c", "2026-03-01T00:00:00Z")],
    );

    expect(merged.map((item) => item.id)).toEqual(["d", "c", "b", "a"]);
  });

  it("deduplicates overlapping pages by video ID and keeps the incoming copy", () => {
    const older = { ...video("a", "2026-01-01T00:00:00Z"), title: "old title" };
    const fresh = { ...video("a", "2026-01-01T00:00:00Z"), title: "new title" };
    const merged = mergeVideoPages([older], [fresh]);

    expect(merged).toHaveLength(1);
    expect(merged[0].title).toBe("new title");
  });

  it("does not mutate either input list", () => {
    const current = [video("a", "2026-01-01T00:00:00Z")];
    const incoming = [video("b", "2026-02-01T00:00:00Z")];

    mergeVideoPages(current, incoming);

    expect(current.map((item) => item.id)).toEqual(["a"]);
    expect(incoming.map((item) => item.id)).toEqual(["b"]);
  });
});

describe("mergePlaylistVideoPages", () => {
  it("preserves playlist order and updates duplicates in place", () => {
    const original = { ...video("b", "2026-02-01T00:00:00Z"), title: "old" };
    const fresh = { ...video("b", "2026-02-01T00:00:00Z"), title: "new" };
    const merged = mergePlaylistVideoPages(
      [video("c", "2026-03-01T00:00:00Z"), original],
      [video("a", "2026-01-01T00:00:00Z"), fresh],
    );

    expect(merged.map((item) => item.id)).toEqual(["c", "b", "a"]);
    expect(merged[1].title).toBe("new");
  });

  it("does not mutate either input list", () => {
    const current = [video("a", "2026-01-01T00:00:00Z")];
    const incoming = [video("b", "2026-02-01T00:00:00Z")];
    mergePlaylistVideoPages(current, incoming);
    expect(current.map((item) => item.id)).toEqual(["a"]);
    expect(incoming.map((item) => item.id)).toEqual(["b"]);
  });
});
