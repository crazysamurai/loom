import { describe, expect, it } from "vitest";
import type { ExtractedMedia, MediaFormat } from "./types";
import { selectDefaultQuality, selectFormats } from "./formats";

const video = (
  itag: number,
  width: number,
  height: number,
  overrides: Partial<MediaFormat> = {},
): MediaFormat => ({
  itag,
  mimeType: "video/mp4",
  codecs: "avc1.640028",
  width,
  height,
  bitrate: 1_000_000,
  initRange: { start: 0, end: 700 },
  indexRange: { start: 701, end: 2200 },
  ...overrides,
});

const audio = (
  itag: number,
  overrides: Partial<MediaFormat> = {},
): MediaFormat => ({
  itag,
  mimeType: "audio/mp4",
  codecs: "mp4a.40.2",
  bitrate: 128_000,
  initRange: { start: 0, end: 600 },
  indexRange: { start: 601, end: 1200 },
  ...overrides,
});

const media = (
  videoFormats: MediaFormat[],
  audioFormats: MediaFormat[] = [audio(140)],
): ExtractedMedia => ({
  durationSeconds: 125,
  videoFormats,
  audioFormats,
});

describe("format selection", () => {
  it("offers distinct resolutions highest first and defaults to the highest", () => {
    const selection = selectFormats(
      media([
        video(18, 640, 360),
        video(137, 1920, 1080),
        video(136, 1280, 720),
      ]),
    );

    expect(selection.qualities.map((quality) => quality.height)).toEqual([
      1080, 720, 360,
    ]);
    expect(selection.qualities[0]).toMatchObject({ itag: 137, width: 1920 });
    expect(selection.audio.itag).toBe(140);
  });

  it("keeps higher-resolution WebM options alongside MP4/AVC streams", () => {
    const selection = selectFormats(
      media(
        [
          video(137, 1920, 1080),
          video(136, 1280, 720),
          video(313, 3840, 2160, {
            mimeType: "video/webm",
            codecs: "vp09.00.51.08",
            bitrate: 20_000_000,
          }),
        ],
        [
          audio(140),
          audio(251, {
            mimeType: "audio/webm",
            codecs: "opus",
            bitrate: 160_000,
          }),
        ],
      ),
    );

    expect(selection.qualities.map((quality) => quality.itag)).toEqual([
      313, 137, 136,
    ]);
    expect(selection.audio.itag).toBe(140);
  });

  it("prefers AVC over VP9 and AV1 at the same resolution, and VP9 over AV1", () => {
    const selection = selectFormats(
      media([
        video(137, 1920, 1080, { bitrate: 4_000_000 }),
        video(248, 1920, 1080, {
          mimeType: "video/webm",
          codecs: "vp09.00.51.08",
          bitrate: 5_000_000,
        }),
        video(399, 1920, 1080, {
          mimeType: "video/mp4",
          codecs: "av01.0.08M.08",
          bitrate: 3_000_000,
        }),
        video(271, 2560, 1440, {
          mimeType: "video/webm",
          codecs: "vp09.00.51.08",
          bitrate: 9_000_000,
        }),
        video(400, 2560, 1440, {
          mimeType: "video/mp4",
          codecs: "av01.0.12M.08",
          bitrate: 7_000_000,
        }),
      ]),
    );

    expect(selection.qualities.map((quality) => quality.itag)).toEqual([
      271, 137,
    ]);
  });

  it("offers AV1 when it is the only codec for a resolution", () => {
    const selection = selectFormats(
      media([
        video(137, 1920, 1080),
        video(401, 3840, 2160, {
          mimeType: "video/mp4",
          codecs: "av01.0.12M.08",
          bitrate: 18_000_000,
        }),
      ]),
    );

    expect(selection.qualities.map((quality) => quality.itag)).toEqual([
      401, 137,
    ]);
  });

  it("chooses the original audio track over a higher-bitrate dub", () => {
    const selection = selectFormats(
      media(
        [video(137, 1920, 1080)],
        [
          audio(140, { bitrate: 128_000, language: "en", isOriginal: true }),
          audio(141, { bitrate: 256_000, language: "es", isDubbed: true }),
        ],
      ),
    );

    expect(selection.audio.itag).toBe(140);
  });

  it("chooses the original audio before preferring a codec", () => {
    const selection = selectFormats(
      media(
        [video(137, 1920, 1080)],
        [
          audio(251, {
            mimeType: "audio/webm",
            codecs: "opus",
            bitrate: 128_000,
            language: "en",
            isOriginal: true,
          }),
          audio(140, { bitrate: 256_000, language: "es", isDubbed: true }),
        ],
      ),
    );

    expect(selection.audio.itag).toBe(251);
  });

  it("does not treat the default track as the original track", () => {
    const selection = selectFormats(
      media(
        [video(137, 1920, 1080)],
        [
          audio(140, {
            bitrate: 128_000,
            language: "en",
            isOriginal: true,
            audioTrack: { id: "en", displayName: "English", isDefault: false },
          }),
          audio(141, {
            bitrate: 256_000,
            language: "es",
            isDubbed: true,
            audioTrack: { id: "es", displayName: "Spanish", isDefault: true },
          }),
        ],
      ),
    );

    expect(selection.audio.itag).toBe(140);
  });

  it("excludes descriptive and secondary audio tracks", () => {
    const selection = selectFormats(
      media(
        [video(137, 1920, 1080)],
        [
          audio(140, { bitrate: 96_000, language: "en", isOriginal: true }),
          audio(141, {
            bitrate: 256_000,
            language: "en",
            isOriginal: true,
            isDescriptive: true,
          }),
          audio(142, {
            bitrate: 256_000,
            language: "en",
            isSecondary: true,
          }),
        ],
      ),
    );

    expect(selection.audio.itag).toBe(140);
  });

  it("falls back to the default track when no original is identified", () => {
    const selection = selectFormats(
      media(
        [video(137, 1920, 1080)],
        [
          audio(140, {
            bitrate: 128_000,
            language: "en",
            audioTrack: { id: "en", displayName: "English", isDefault: false },
          }),
          audio(141, {
            bitrate: 256_000,
            language: "es",
            isDubbed: true,
            audioTrack: { id: "es", displayName: "Spanish", isDefault: true },
          }),
        ],
      ),
    );

    expect(selection.audio.itag).toBe(141);
  });

  it("can select a requested language and falls back to the original", () => {
    const tracks = [
      audio(140, { language: "en", isOriginal: true }),
      audio(141, { language: "es", isDubbed: true }),
    ];
    const videos = [video(137, 1920, 1080)];

    expect(
      selectFormats(media(videos, tracks), { audio: { language: "es" } }).audio
        .itag,
    ).toBe(141);
    expect(
      selectFormats(media(videos, tracks), { audio: { language: "fr" } }).audio
        .itag,
    ).toBe(140);
  });

  it("falls back to WebM/VP9 and Opus only when MP4 alternatives are unusable", () => {
    const selection = selectFormats(
      media(
        [
          video(248, 1920, 1080, {
            mimeType: "video/webm",
            codecs: "vp09.00.51.08",
          }),
          video(247, 1280, 720, {
            mimeType: "video/webm",
            codecs: "vp09.00.51.08",
          }),
        ],
        [
          audio(251, {
            mimeType: "audio/webm",
            codecs: "opus",
            bitrate: 160_000,
          }),
        ],
      ),
    );

    expect(selection.qualities.map((quality) => quality.itag)).toEqual([
      248, 247,
    ]);
    expect(selection.audio.itag).toBe(251);
  });

  it("keeps the highest-bitrate format when resolutions repeat", () => {
    const selection = selectFormats(
      media([
        video(137, 1920, 1080, { bitrate: 2_000_000 }),
        video(299, 1920, 1080, { bitrate: 6_000_000 }),
        video(136, 1280, 720),
      ]),
    );

    expect(selection.qualities.map((quality) => quality.itag)).toEqual([
      299, 136,
    ]);
  });

  it("omits formats without byte ranges from the quality options", () => {
    const selection = selectFormats(
      media([
        video(137, 1920, 1080, { indexRange: undefined }),
        video(136, 1280, 720),
      ]),
    );

    expect(selection.qualities.map((quality) => quality.itag)).toEqual([136]);
  });

  it("reports when no usable video or audio format exists", () => {
    expect(() =>
      selectFormats(media([video(137, 1920, 1080, { initRange: undefined })])),
    ).toThrow("No usable video formats");
    expect(() => selectFormats(media([video(136, 1280, 720)], []))).toThrow(
      "No usable audio formats",
    );
  });

  it("keeps 1440p and 2160p available as manual quality options", () => {
    const selection = selectFormats(
      media([
        video(313, 3840, 2160),
        video(271, 2560, 1440),
        video(137, 1920, 1080),
      ]),
    );

    expect(selection.qualities.map((quality) => quality.label)).toEqual([
      "2160p",
      "1440p",
      "1080p",
    ]);
  });
});

describe("default quality selection", () => {
  const qualities = selectFormats(
    media([
      video(313, 3840, 2160),
      video(271, 2560, 1440),
      video(137, 1920, 1080),
      video(136, 1280, 720),
      video(135, 854, 480),
      video(134, 640, 360),
      video(133, 426, 240),
    ]),
  ).qualities;

  it("uses the highest quality up to 1080p when data saver is off", () => {
    expect(selectDefaultQuality(qualities, false)?.label).toBe("1080p");
  });

  it("falls back to the next best quality when 1080p is unavailable", () => {
    const with1440and720 = qualities.filter(
      (quality) => quality.height !== 1080,
    );
    expect(selectDefaultQuality(with1440and720, false)?.label).toBe("720p");
  });

  it("uses the highest quality up to 360p when data saver is on", () => {
    expect(selectDefaultQuality(qualities, true)?.label).toBe("360p");
  });

  it("falls back to the lowest available quality when none fits the cap", () => {
    const onlyHigh = qualities.filter((quality) => quality.height >= 720);
    expect(selectDefaultQuality(onlyHigh, true)?.label).toBe("720p");

    const veryHigh = qualities.filter((quality) => quality.height >= 1440);
    expect(selectDefaultQuality(veryHigh, false)?.label).toBe("1440p");
  });

  it("works regardless of quality input order", () => {
    const reversed = [...qualities].reverse();
    expect(selectDefaultQuality(reversed, true)?.label).toBe("360p");
    expect(selectDefaultQuality(reversed, false)?.label).toBe("1080p");
  });

  it("returns null when no quality options exist", () => {
    expect(selectDefaultQuality([], false)).toBeNull();
    expect(selectDefaultQuality([], true)).toBeNull();
  });
});
