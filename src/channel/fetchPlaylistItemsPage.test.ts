import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPlaylistItemsPage } from "./fetchPlaylistItemsPage";

function response(body: unknown, ok = true) {
  return {
    ok,
    json: async () => body,
  } as unknown as Response;
}

function playlistItem(id: string, title = `Video ${id}`) {
  return {
    snippet: {
      resourceId: { videoId: id },
      channelId: "UC123",
      channelTitle: "Example",
      title,
      publishedAt: "2026-01-01T00:00:00Z",
      thumbnails: {
        high: { url: `high-${id}.jpg` },
        maxres: { url: `max-${id}.jpg` },
      },
    },
  };
}

function detail(id: string) {
  return {
    id,
    contentDetails: { duration: "PT4M" },
    statistics: { likeCount: "10", viewCount: "100" },
  };
}

const channel = { image: "avatar.jpg", handle: "@example" };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchPlaylistItemsPage", () => {
  it("fetches playlist items and preserves playlist order", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        response({
          nextPageToken: "next",
          items: [playlistItem("second"), playlistItem("first")],
        }),
      )
      .mockResolvedValueOnce(
        response({ items: [detail("second"), detail("first")] }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const page = await fetchPlaylistItemsPage("PL123", channel, {
      pageToken: "a+b",
    });

    const playlistUrl = String(fetchMock.mock.calls[0][0]);
    expect(playlistUrl).toContain("/playlistItems?part=snippet");
    expect(playlistUrl).toContain("maxResults=15");
    expect(playlistUrl).toContain("playlistId=PL123");
    expect(playlistUrl).toContain("pageToken=a%2Bb");
    expect(String(fetchMock.mock.calls[1][0])).toContain("id=second,first");

    expect(page.nextPageToken).toBe("next");
    expect(page.videos.map((video) => video.id)).toEqual(["second", "first"]);
    expect(page.videos[0]).toMatchObject({
      avatar: "avatar.jpg",
      channelHandle: "@example",
      title: "Video second",
      thumbnail: "max-second.jpg",
      duration: "PT4M",
      formattedDuration: "4:00",
      durationSeconds: 240,
    });
  });

  it("caps the page size at 15 and keeps empty continuation tokens", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(response({ items: [], nextPageToken: "more" }));
    vi.stubGlobal("fetch", fetchMock);

    const page = await fetchPlaylistItemsPage("PL123", channel, {
      limit: 200,
    });

    expect(String(fetchMock.mock.calls[0][0])).toContain("maxResults=15");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(page).toEqual({ videos: [], nextPageToken: "more" });
  });

  it("skips items without details and throws clear errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          response({
            items: [playlistItem("available"), playlistItem("missing")],
          }),
        )
        .mockResolvedValueOnce(response({ items: [detail("available")] })),
    );
    const page = await fetchPlaylistItemsPage("PL123", channel);
    expect(page.videos.map((video) => video.id)).toEqual(["available"]);

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(fetchPlaylistItemsPage("PL123", channel)).rejects.toThrow(
      "Network error, failed to fetch playlist",
    );

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(response({ error: { code: 403 } }, false)),
    );
    await expect(fetchPlaylistItemsPage("PL123", channel)).rejects.toThrow(
      "Unable to fetch playlist",
    );
  });
});
