import type { ExtractedMedia, FormatSelection, MediaFormat, QualityOption } from "./types";

export const DATA_SAVER_MAX_HEIGHT = 360;
export const STANDARD_MAX_HEIGHT = 1080;

export type AudioPreference = "original" | { language: string };

export type FormatSelectionOptions = {
  audio?: AudioPreference;
};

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
const isAv1 = (format: MediaFormat) =>
  format.codecs.startsWith("av01") && format.mimeType.startsWith("video/");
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

const pickBestAudio = (formats: MediaFormat[]) =>
  [...preferCodec(formats, [isM4a, isOpus])].sort(
    (left, right) => right.bitrate - left.bitrate,
  )[0]!;

const selectAudio = (
  audios: MediaFormat[],
  preference: AudioPreference,
): MediaFormat => {
  const mainAudio = audios.filter(
    (format) => !format.isDescriptive && !format.isSecondary,
  );
  const original = mainAudio.filter((format) => format.isOriginal);
  const matching =
    preference === "original"
      ? original
      : mainAudio.filter((format) => format.language === preference.language);

  if (matching.length > 0) return pickBestAudio(matching);
  if (original.length > 0) return pickBestAudio(original);

  const defaults = mainAudio.filter((format) => format.audioTrack?.isDefault);
  if (defaults.length > 0) return pickBestAudio(defaults);

  return pickBestAudio(mainAudio.length > 0 ? mainAudio : audios);
};

export function selectFormats(
  media: ExtractedMedia,
  options: FormatSelectionOptions = {},
): FormatSelection {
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

  const byResolution = new Map<string, MediaFormat[]>();
  for (const format of videos) {
    const key = `${format.width}x${format.height}`;
    const formats = byResolution.get(key);
    if (formats) formats.push(format);
    else byResolution.set(key, [format]);
  }

  // Prefer widely supported codecs within each resolution so higher
  // resolutions are not dropped just because AVC stops at 1080p.
  const bestByResolution = [...byResolution.values()].map(
    (formats) =>
      [...preferCodec(formats, [isAvc, isVp9, isAv1])].sort(
        (left, right) => right.bitrate - left.bitrate,
      )[0]!,
  );

  const qualities = bestByResolution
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

  const audio = selectAudio(audios, options.audio ?? "original");

  return { qualities, audio };
}

export function selectDefaultQuality(
  qualities: QualityOption[],
  dataSaver: boolean,
): QualityOption | null {
  if (qualities.length === 0) return null;
  const maxHeight = dataSaver ? DATA_SAVER_MAX_HEIGHT : STANDARD_MAX_HEIGHT;
  let withinCap: QualityOption | null = null;

  for (const quality of qualities) {
    if (quality.height > maxHeight) continue;
    if (
      !withinCap ||
      quality.height > withinCap.height ||
      (quality.height === withinCap.height &&
        quality.bitrate > withinCap.bitrate)
    ) {
      withinCap = quality;
    }
  }
  if (withinCap) return withinCap;

  return qualities.reduce((lowest, quality) => {
    if (quality.height < lowest.height) return quality;
    if (quality.height === lowest.height && quality.bitrate < lowest.bitrate) {
      return quality;
    }
    return lowest;
  });
}
