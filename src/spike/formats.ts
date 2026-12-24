import type { ExtractedMedia, FormatSelection, MediaFormat } from "./types";

const hasRange = (range: MediaFormat["initRange"]) =>
  range !== undefined &&
  Number.isInteger(range.start) &&
  Number.isInteger(range.end) &&
  range.start >= 0 &&
  range.end >= range.start;

const isAvc = (format: MediaFormat) =>
  format.mimeType === "video/mp4" && format.codecs.startsWith("avc1");
const isVp9 = (format: MediaFormat) =>
  format.mimeType === "video/webm" && /^vp0?9(?:\.|$)/.test(format.codecs);
const isM4a = (format: MediaFormat) =>
  format.mimeType === "audio/mp4" && format.codecs.startsWith("mp4a");
const isOpus = (format: MediaFormat) =>
  format.mimeType === "audio/webm" && format.codecs.startsWith("opus");

const usable = (format: MediaFormat) =>
  Boolean(format.mimeType && format.codecs) &&
  Number.isFinite(format.bitrate) &&
  format.bitrate > 0 &&
  hasRange(format.initRange) &&
  hasRange(format.indexRange);

const preferCodec = (
  formats: MediaFormat[],
  codecs: Array<(format: MediaFormat) => boolean>,
) => {
  for (const matches of codecs) {
    const preferred = formats.filter(matches);
    if (preferred.length > 0) return preferred;
  }
  return formats;
};

export function selectFormats(media: ExtractedMedia): FormatSelection {
  const videos = media.videoFormats.filter(
    (format) =>
      usable(format) &&
      typeof format.width === "number" &&
      format.width > 0 &&
      typeof format.height === "number" &&
      format.height > 0,
  );
  const audios = media.audioFormats.filter(usable);

  if (videos.length === 0) {
    throw new Error("No usable video formats were found.");
  }
  if (audios.length === 0) {
    throw new Error("No usable audio formats were found.");
  }

  const byResolution = new Map<string, MediaFormat>();
  for (const format of preferCodec(videos, [isAvc, isVp9])) {
    const key = `${format.width}x${format.height}`;
    const existing = byResolution.get(key);
    if (!existing || format.bitrate > existing.bitrate) {
      byResolution.set(key, format);
    }
  }

  const qualities = [...byResolution.values()]
    .sort(
      (left, right) =>
        right.height! * right.width! - left.height! * left.width! ||
        right.height! - left.height! ||
        right.bitrate - left.bitrate,
    )
    .map((format) => ({
      itag: format.itag,
      label: `${format.height}p`,
      width: format.width!,
      height: format.height!,
      bitrate: format.bitrate,
      format,
    }));

  const preferredAudios = [...preferCodec(audios, [isM4a, isOpus])].sort(
    (left, right) => right.bitrate - left.bitrate,
  )[0]!;

  const audioByItag = new Map<number, MediaFormat>();
  // Keep every usable audio codec available in the diagnostic selector; the
  // default still prefers M4A below, but alternate low-bitrate Opus streams
  // must remain selectable for the comparison.
  for (const format of audios) {
    const existing = audioByItag.get(format.itag);
    if (!existing || format.bitrate > existing.bitrate) {
      audioByItag.set(format.itag, format);
    }
  }
  const audioOptions = [...audioByItag.values()].sort(
    (left, right) => right.bitrate - left.bitrate,
  );

  return { qualities, audio: preferredAudios, audios: audioOptions };
}
