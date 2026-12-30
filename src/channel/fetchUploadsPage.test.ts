import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchUploadsPage } from "./fetchUploadsPage";

const channel = {
  uploadsPlaylistId: "UU123",
  image: "avatar.jpg",
  handle: "@example",
};

function response(body: unknown, ok = true) {
  return {
    ok,
    json: async () => body,
  } as unknown as Response;
}

function playlistItem(
  id: string,
  publishedAt: string,
  title = `Video ${id}`,
) {
  return {
    snippet: {
      resourceId: { videoId: id },
      channelId: "UC123",
      channelTitle: "Example",
      title,
      publishedAt,
      thumbnails: {
        high: { url: `high-${id}.jpg` },
        maxres: { url: `max-${id}.jpg` },
      },
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchUploadsPage", () => {
  it("requests a page, batches video details and returns newest-first videos with the next token", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        response({
          nextPageToken: "next-page",
          items: [
            playlistItem("older", "2026-01-01T00:00:00Z"),
            playlistItem("newer", "2026-02-01T00:00:00Z"),
          ],
        }),
      )
      .mockResolvedValueOnce(
        response({
          items: [
            {
              id: "older",
              contentDetails: { duration: "PT4M" },
              statistics: { likeCount: "10", viewCount: "100" },
            },
            {
              id: "newer",
              contentDetails: { duration: "PT1H2M3S" },
              statistics: { likeCount: "20", viewCount: "200" },
            },
          ],
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const page = await fetchUploadsPage(channel, 50, "a+b");

    const playlistUrl = String(fetchMock.mock.calls[0][0]);
    expect(playlistUrl).toContain("/playlistItems?part=snippet");
    expect(playlistUrl).toContain("maxResults=15");
    expect(playlistUrl).toContain("playlistId=UU123");
    expect(playlistUrl).toContain("pageToken=a%2Bb");
    const detailsUrl = String(fetchMock.mock.calls[1][0]);
    expect(detailsUrl).toContain("/videos?part=contentDetails,statistics");
    expect(detailsUrl).toContain("id=older,newer");

    expect(page.nextPageToken).toBe("next-page");
    expect(page.videos.map((video) => video.id)).toEqual(["newer", "older"]);
    expect(page.videos[0]).toMatchObject({
      id: "newer",
      channelId: "UC123",
      avatar: "avatar.jpg",
      title: "Video newer",
      thumbnail: "max-newer.jpg",
      publishedAt: "2026-02-01T00:00:00Z",
      channelTitle: "Example",
      channelHandle: "@example",
      duration: "PT1H2M3S",
      formattedDuration: "1:02:03",
      durationSeconds: 3723,
      likeCount: "20",
      viewCount: "200",
    });
  });

  it("caps page size at 15 and returns an empty terminal page without requesting details", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(response({ items: [] }));
    vi.stubGlobal("fetch", fetchMock);

    const page = await fetchUploadsPage(channel, 200);

    expect(String(fetchMock.mock.calls[0][0])).toContain("maxResults=15");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(page).toEqual({ videos: [], nextPageToken: null });
  });

  it("keeps a continuation token on an empty page and skips items without details", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        response({ items: [], nextPageToken: "more" }),
      );
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchUploadsPage(channel, 50, "token")).resolves.toEqual({
      videos: [],
      nextPageToken: "more",
    });

    const partialFetch = vi
      .fn()
      .mockResolvedValueOnce(
        response({
          items: [
            playlistItem("available", "2026-01-01T00:00:00Z"),
            playlistItem("private", "2026-01-02T00:00:00Z"),
          ],
        }),
      )
      .mockResolvedValueOnce(
        response({
          items: [
            {
              id: "available",
              contentDetails: { duration: "PT4M" },
              statistics: {},
            },
          ],
        }),
      );
    vi.stubGlobal("fetch", partialFetch);

    const page = await fetchUploadsPage(channel, 50);
    expect(page.videos.map((video) => video.id)).toEqual(["available"]);
  });

  it("throws clear errors for network and API failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("offline")),
    );
    await expect(fetchUploadsPage(channel, 50)).rejects.toThrow(
      "Network error, failed to fetch uploads",
    );

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(response({ error: { code: 403 } }, false)),
    );
    await expect(fetchUploadsPage(channel, 50)).rejects.toThrow(
      "Unable to fetch uploads",
    );

    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          response({
            items: [playlistItem("one", "2026-01-01T00:00:00Z")],
          }),
        )
        .mockRejectedValueOnce(new Error("offline")),
    );
    await expect(fetchUploadsPage(channel, 50)).rejects.toThrow(
      "Network error, failed to fetch video details",
    );
  });
});
