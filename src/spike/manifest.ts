import type { MediaFormat } from "./types";

type ManifestInput = {
  durationSeconds: number;
  video: MediaFormat;
  audio?: MediaFormat;
};

const escapeXml = (value: string | number) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

const formatDuration = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    throw new Error("The video duration must be a positive number.");
  }
  return `PT${Number(seconds.toFixed(3))}S`;
};

const validateFormat = (format: MediaFormat, kind: "video" | "audio") => {
  if (!format.url) {
    throw new Error(`The ${kind} stream has no resolved URL.`);
  }
  if (!format.mimeType || !format.codecs) {
    throw new Error(`The ${kind} stream is missing its MIME type or codec.`);
  }
  if (
    !Number.isInteger(format.bitrate) ||
    format.bitrate <= 0 ||
    !format.initRange ||
    !format.indexRange
  ) {
    throw new Error(`The ${kind} stream is missing byte-range metadata.`);
  }
};

const range = (value: { start: number; end: number }) =>
  `${value.start}-${value.end}`;

const representation = (
  id: string,
  format: MediaFormat,
  dimensions = "",
) => `      <Representation
        id="${escapeXml(id)}"
        bandwidth="${format.bitrate}"${dimensions}
        codecs="${escapeXml(format.codecs)}"
      >
        <BaseURL>${escapeXml(format.url!)}</BaseURL>
        <SegmentBase indexRange="${range(format.indexRange!)}">
          <Initialization range="${range(format.initRange!)}" />
        </SegmentBase>
      </Representation>`;

export function buildDashManifest({
  durationSeconds,
  video,
  audio,
}: ManifestInput) {
  validateFormat(video, "video");
  if (audio) validateFormat(audio, "audio");

  const videoDimensions = `\n        width="${video.width}"\n        height="${video.height}"`;
  const videoRepresentation = representation(
    `video-${video.itag}`,
    video,
    videoDimensions,
  );
  const audioSet = audio
    ? `    <AdaptationSet
      mimeType="${escapeXml(audio.mimeType)}"
      contentType="audio"
      segmentAlignment="true"
      subsegmentAlignment="true"
      startWithSAP="1"
    >
${representation(`audio-${audio.itag}`, audio)}
    </AdaptationSet>\n`
    : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<MPD
  xmlns="urn:mpeg:dash:schema:mpd:2011"
  profiles="urn:mpeg:dash:profile:isoff-main:2011"
  type="static"
  mediaPresentationDuration="${formatDuration(durationSeconds)}"
  minBufferTime="PT1.5S"
>
  <Period>
    <AdaptationSet
      mimeType="${escapeXml(video.mimeType)}"
      contentType="video"
      segmentAlignment="true"
      subsegmentAlignment="true"
      startWithSAP="1"
    >
${videoRepresentation}
    </AdaptationSet>
${audioSet}  </Period>
</MPD>
`;
}
