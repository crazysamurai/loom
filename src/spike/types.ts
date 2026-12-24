export type ByteRange = {
  start: number;
  end: number;
};

export type MediaFormat = {
  itag: number;
  mimeType: string;
  codecs: string;
  bitrate: number;
  initRange?: ByteRange;
  indexRange?: ByteRange;
  url?: string;
  width?: number;
  height?: number;
};

export type ExtractedMedia = {
  durationSeconds: number;
  videoFormats: MediaFormat[];
  audioFormats: MediaFormat[];
};

export type QualityOption = {
  itag: number;
  label: string;
  width: number;
  height: number;
  bitrate: number;
  format: MediaFormat;
};

export type FormatSelection = {
  qualities: QualityOption[];
  audio: MediaFormat;
  audios: MediaFormat[];
};
