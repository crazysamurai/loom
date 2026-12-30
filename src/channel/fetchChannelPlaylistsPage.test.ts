import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchChannelPlaylistsPage } from "./fetchChannelPlaylistsPage";

function response(body: unknown, ok = true) {
  return {
    ok,
    json: async () => body,
  } as unknown as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchChannelPlaylistsPage", () => {
  it("requests channel playlists and maps card fields", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      response({
        nextPageToken: "next-page",
        items: [
          {
            id: "PL1",
            snippet: {
              title: "Favorites",
              channelId: "UC123",
              channelTitle: "Example Channel",
              thumbnails: {
                medium: { url: "medium.jpg" },
                maxres: { url: "max.jpg" },
              },
            },
            contentDetails: { itemCount: 12 },
          },
          {
            id: "PL2",
            snippet: { title: "No thumbnail" },
            contentDetails: { itemCount: 1 },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const page = await fetchChannelPlaylistsPage("UC123", 50, "a+b");

    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain("/playlists?part=snippet,contentDetails");
    expect(url).toContain("maxResults=15");
    expect(url).toContain("channelId=UC123");
    expect(url).toContain("pageToken=a%2Bb");

    expect(page.nextPageToken).toBe("next-page");
    expect(page.playlists).toHaveLength(2);
    expect(page.playlists[0]).toEqual({
      id: "PL1",
      title: "Favorites",
      cover: "max.jpg",
      videoCount: "12",
      channelId: "UC123",
      channelTitle: "Example Channel",
    });
    expect(page.playlists[1]).toMatchObject({
      id: "PL2",
      title: "No thumbnail",
      cover: "",
      videoCount: "1",
    });
  });

  it("returns empty pages and throws clear errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(response({ items: [] })),
    );
    await expect(fetchChannelPlaylistsPage("UC123")).resolves.toEqual({
      playlists: [],
      nextPageToken: null,
    });

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(fetchChannelPlaylistsPage("UC123")).rejects.toThrow(
      "Network error, failed to fetch playlists",
    );

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(response({ error: { code: 403 } }, false)),
    );
    await expect(fetchChannelPlaylistsPage("UC123")).rejects.toThrow(
      "Unable to fetch playlists",
    );
  });
});
