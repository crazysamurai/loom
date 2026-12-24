import { describe, expect, it } from "vitest";
import type { ExtractedMedia, MediaFormat } from "./types";
import { selectFormats } from "./formats";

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

  it("prefers MP4/AVC video and M4A audio over higher-resolution WebM alternatives", () => {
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
      137, 136,
    ]);
    expect(selection.audio.itag).toBe(140);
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
});
