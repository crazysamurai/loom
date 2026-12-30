import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPlaylistDetails } from "./fetchPlaylistDetails";

function response(body: unknown, ok = true) {
  return {
    ok,
    json: async () => body,
  } as unknown as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchPlaylistDetails", () => {
  it("fetches playlist metadata and its channel avatar and handle", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        response({
          items: [
            {
              id: "PL123",
              snippet: {
                title: "Watch later",
                channelId: "UC123",
                channelTitle: "Snippet Channel",
                thumbnails: { high: { url: "cover.jpg" } },
              },
              contentDetails: { itemCount: 25 },
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        response({
          items: [
            {
              id: "UC123",
              snippet: {
                title: "Example Channel",
                customUrl: "@example",
                thumbnails: { high: { url: "avatar.jpg" } },
              },
              statistics: {},
              contentDetails: { relatedPlaylists: { uploads: "UU123" } },
            },
          ],
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const details = await fetchPlaylistDetails("PL123");

    expect(String(fetchMock.mock.calls[0][0])).toContain(
      "/playlists?part=snippet,contentDetails&id=PL123",
    );
    expect(String(fetchMock.mock.calls[1][0])).toContain("/channels?");
    expect(details).toEqual({
      id: "PL123",
      title: "Watch later",
      cover: "cover.jpg",
      videoCount: "25",
      channelId: "UC123",
      channelName: "Example Channel",
      channelHandle: "@example",
      channelImage: "avatar.jpg",
    });
  });

  it("falls back to playlist channel fields if channel details fail", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          response({
            items: [
              {
                id: "PL123",
                snippet: {
                  title: "Watch later",
                  channelId: "UC123",
                  channelTitle: "Snippet Channel",
                },
                contentDetails: { itemCount: "3" },
              },
            ],
          }),
        )
        .mockRejectedValueOnce(new Error("offline")),
    );

    const details = await fetchPlaylistDetails("PL123");
    expect(details).toMatchObject({
      channelId: "UC123",
      channelName: "Snippet Channel",
      channelHandle: "",
      channelImage: "",
      videoCount: "3",
    });
  });

  it("throws clear errors for network, API, and missing playlist responses", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(fetchPlaylistDetails("PL123")).rejects.toThrow(
      "Network error, failed to fetch playlist",
    );

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(response({ error: { code: 403 } }, false)),
    );
    await expect(fetchPlaylistDetails("PL123")).rejects.toThrow(
      "Unable to fetch playlist",
    );

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response({ items: [] })));
    await expect(fetchPlaylistDetails("PL123")).rejects.toThrow(
      "Unable to fetch playlist",
    );
  });
});
