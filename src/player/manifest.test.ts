import { DOMParser } from "@xmldom/xmldom";
import { describe, expect, it } from "vitest";
import { buildDashManifest } from "./manifest";
import type { MediaFormat } from "./types";

const video: MediaFormat = {
  itag: 137,
  mimeType: "video/mp4",
  codecs: "avc1.640028",
  width: 1920,
  height: 1080,
  bitrate: 4_500_000,
  url: "https://stream.example/video?itag=137&sig=a%2Fb&expire=1",
  initRange: { start: 0, end: 741 },
  indexRange: { start: 742, end: 2249 },
};

const audio: MediaFormat = {
  itag: 140,
  mimeType: "audio/mp4",
  codecs: "mp4a.40.2",
  bitrate: 128_000,
  url: "https://stream.example/audio?itag=140&sig=x%3Dy",
  initRange: { start: 0, end: 615 },
  indexRange: { start: 616, end: 1234 },
};

describe("DASH manifest", () => {
  it("supports a video-only control fixture", () => {
    const xml = buildDashManifest({ durationSeconds: 70, video });
    const document = new DOMParser().parseFromString(xml, "text/xml");
    expect(document.getElementsByTagName("AdaptationSet")).toHaveLength(1);
    expect(document.getElementsByTagName("BaseURL")[0]?.textContent).toBe(video.url);
    expect(xml).not.toContain('contentType="audio"');
  });

  it("combines the chosen video and audio representations into valid static XML", () => {
    const xml = buildDashManifest({
      durationSeconds: 125.5,
      video,
      audio,
    });
    const document = new DOMParser({
      onError: (level, message) => {
        if (level !== "warning") {
          throw new Error(message);
        }
      },
    }).parseFromString(xml, "text/xml");
    const mpd = document.documentElement!;

    expect(mpd.tagName).toBe("MPD");
    expect(mpd.getAttribute("type")).toBe("static");
    expect(mpd.getAttribute("mediaPresentationDuration")).toBe("PT125.5S");

    const adaptationSets = Array.from(
      document.getElementsByTagName("AdaptationSet"),
    );
    expect(adaptationSets.map((set) => set.getAttribute("mimeType"))).toEqual([
      "video/mp4",
      "audio/mp4",
    ]);

    const representations = Array.from(
      document.getElementsByTagName("Representation"),
    );
    expect(representations).toHaveLength(2);
    expect(representations[0]?.getAttribute("codecs")).toBe("avc1.640028");
    expect(representations[0]?.getAttribute("width")).toBe("1920");
    expect(representations[0]?.getAttribute("height")).toBe("1080");
    expect(representations[0]?.getAttribute("bandwidth")).toBe("4500000");
    expect(representations[1]?.getAttribute("bandwidth")).toBe("128000");

    const baseUrls = Array.from(document.getElementsByTagName("BaseURL")).map(
      (node) => node.textContent,
    );
    expect(baseUrls).toEqual([video.url, audio.url]);

    const initializations = Array.from(
      document.getElementsByTagName("Initialization"),
    );
    expect(initializations.map((node) => node.getAttribute("range"))).toEqual([
      "0-741",
      "0-615",
    ]);

    const segmentBases = Array.from(
      document.getElementsByTagName("SegmentBase"),
    );
    expect(segmentBases.map((node) => node.getAttribute("indexRange"))).toEqual(
      ["742-2249", "616-1234"],
    );
    expect(xml).toContain("&amp;sig=");
    expect(xml).not.toContain("&sig=");
  });

  it("refuses to build a manifest with an unresolved stream or invalid duration", () => {
    expect(() =>
      buildDashManifest({
        durationSeconds: 10,
        video: { ...video, url: undefined },
        audio,
      }),
    ).toThrow("no resolved URL");
    expect(() =>
      buildDashManifest({
        durationSeconds: 10,
        video,
        audio: { ...audio, initRange: undefined },
      }),
    ).toThrow("byte-range metadata");
    expect(() =>
      buildDashManifest({ durationSeconds: 0, video, audio }),
    ).toThrow("duration");
  });
});
