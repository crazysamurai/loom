import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock("youtubei.js/react-native", () => ({
  Innertube: { create: mocks.create },
}));

import { extractStreams } from "./youtube";

describe("player stream resolution", () => {
  it("resolves URLs from the same response that supplied the byte ranges", async () => {
    const video = {
      itag: 137,
      mime_type: 'video/mp4; codecs="avc1.640028"',
      bitrate: 4_500_000,
      width: 1920,
      height: 1080,
      init_range: { start: 0, end: 741 },
      index_range: { start: 742, end: 2249 },
      has_video: true,
      has_audio: false,
      has_text: false,
      decipher: vi.fn().mockResolvedValue("https://stream.example/original-video"),
    };
    const audio = {
      itag: 140,
      mime_type: 'audio/mp4; codecs="mp4a.40.2"',
      bitrate: 128_000,
      init_range: { start: 0, end: 615 },
      index_range: { start: 616, end: 1234 },
      has_video: false,
      has_audio: true,
      has_text: false,
      language: "en",
      is_original: true,
      is_dubbed: false,
      audio_track: {
        id: "en",
        display_name: "English",
        audio_is_default: false,
      },
      decipher: vi.fn().mockResolvedValue("https://stream.example/original-audio"),
    };
    const player = {};
    const getBasicInfo = vi.fn().mockResolvedValue({
      playability_status: { status: "OK" },
      basic_info: { title: "Example", duration: 125 },
      streaming_data: { adaptive_formats: [video, audio] },
    });
    const getStreamingData = vi.fn().mockResolvedValue({
      url: "https://stream.example/different-response",
    });
    mocks.create.mockResolvedValue({ getBasicInfo, getStreamingData, session: { player } });

    const streams = await extractStreams("aqz-KE-bpKQ");
    expect(await streams.resolveUrl(streams.media.videoFormats[0]!)).toBe(
      "https://stream.example/original-video",
    );
    expect(await streams.resolveUrl(streams.media.audioFormats[0]!)).toBe(
      "https://stream.example/original-audio",
    );
    expect(streams.media.audioFormats[0]).toMatchObject({
      language: "en",
      isOriginal: true,
      isDubbed: false,
      audioTrack: { id: "en", displayName: "English", isDefault: false },
    });
    expect(video.decipher).toHaveBeenCalledWith(player);
    expect(audio.decipher).toHaveBeenCalledWith(player);
    expect(getBasicInfo).toHaveBeenCalledTimes(1);
    expect(getStreamingData).not.toHaveBeenCalled();
  });
});
