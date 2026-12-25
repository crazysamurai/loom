export type ByteRange = {
  start: number;
  end: number;
};

export type AudioTrack = {
  id: string;
  displayName: string;
  isDefault: boolean;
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
  audioTrack?: AudioTrack;
  language?: string;
  isOriginal?: boolean;
  isDubbed?: boolean;
  isAutoDubbed?: boolean;
  isDescriptive?: boolean;
  isSecondary?: boolean;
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
};
