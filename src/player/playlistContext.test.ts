import { describe, expect, it } from "vitest";
import {
  parsePlaylistContext,
  samePlaylistContext,
} from "./playlistContext";

describe("parsePlaylistContext", () => {
  it("parses string and array route params", () => {
    expect(parsePlaylistContext("PL1", "Favorites")).toEqual({
      id: "PL1",
      title: "Favorites",
    });
    expect(parsePlaylistContext(["PL2", "other"], ["Watch later"])).toEqual({
      id: "PL2",
      title: "Watch later",
    });
  });

  it("returns null when there is no playlist ID", () => {
    expect(parsePlaylistContext(undefined, "Favorites")).toBeNull();
    expect(parsePlaylistContext("  ", "Favorites")).toBeNull();
    expect(parsePlaylistContext([], "Favorites")).toBeNull();
  });

  it("defaults a missing title to an empty string", () => {
    expect(parsePlaylistContext("PL1")).toEqual({ id: "PL1", title: "" });
  });
});

describe("samePlaylistContext", () => {
  it("compares by ID and title", () => {
    expect(
      samePlaylistContext({ id: "PL1", title: "A" }, { id: "PL1", title: "A" }),
    ).toBe(true);
    expect(
      samePlaylistContext({ id: "PL1", title: "A" }, { id: "PL1", title: "B" }),
    ).toBe(false);
    expect(samePlaylistContext(null, null)).toBe(true);
    expect(samePlaylistContext({ id: "PL1", title: "A" }, null)).toBe(false);
  });
});
