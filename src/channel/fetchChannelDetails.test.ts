import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchChannelDetails } from "./fetchChannelDetails";

function response(body: unknown, ok = true) {
  return {
    ok,
    json: async () => body,
  } as unknown as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchChannelDetails", () => {
  it("looks up a channel by handle and parses banner, avatar, handle and statistics", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      response({
        items: [
          {
            id: "UC123",
            snippet: {
              title: "Example Channel",
              customUrl: "@example",
              thumbnails: {
                default: { url: "default.jpg" },
                high: { url: "high.jpg" },
              },
            },
            statistics: {
              subscriberCount: "1500",
              videoCount: "42",
              viewCount: "123456",
            },
            brandingSettings: {
              image: { bannerExternalUrl: "banner.jpg" },
            },
            contentDetails: {
              relatedPlaylists: { uploads: "UU123" },
            },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const channel = await fetchChannelDetails({ handle: "@example" });

    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain("/channels?part=snippet,statistics,contentDetails,brandingSettings");
    expect(url).toContain("forHandle=example");
    expect(url).not.toContain("forHandle=%40");
    expect(channel).toEqual({
      id: "UC123",
      name: "Example Channel",
      handle: "@example",
      subscribers: "1500",
      videoCount: "42",
      viewCount: "123456",
      image: "high.jpg",
      banner: "banner.jpg",
      uploadsPlaylistId: "UU123",
    });
  });

  it("looks up a channel by ID and tolerates missing optional fields", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      response({
        items: [
          {
            id: "UC999",
            snippet: {
              title: "No Extras",
              thumbnails: { default: { url: "default.jpg" } },
            },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const channel = await fetchChannelDetails({ channelId: "UC999" });

    expect(String(fetchMock.mock.calls[0][0])).toContain("id=UC999");
    expect(channel).toMatchObject({
      id: "UC999",
      name: "No Extras",
      handle: "",
      subscribers: "",
      videoCount: "",
      viewCount: "",
      image: "default.jpg",
      banner: "",
      uploadsPlaylistId: "",
    });
  });

  it("reports missing channels with the lookup-specific message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(response({ items: [] })),
    );

    await expect(
      fetchChannelDetails({ handle: "missing" }),
    ).rejects.toThrow("Channel not found, please check the handle");
    await expect(
      fetchChannelDetails({ channelId: "UCmissing" }),
    ).rejects.toThrow("Channel not found");
  });

  it("distinguishes network failures from unsuccessful API responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("offline")),
    );
    await expect(
      fetchChannelDetails({ channelId: "UC1" }),
    ).rejects.toThrow("Network Error, failed to fetch channel");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(response({ error: { code: 403 } }, false)),
    );
    await expect(
      fetchChannelDetails({ channelId: "UC1" }),
    ).rejects.toThrow("Unable to fetch channel");
  });
});
