import "./polyfills";
import { Innertube } from "youtubei.js/react-native";
import { selectFormats } from "./formats";
import type { ByteRange, ExtractedMedia, MediaFormat } from "./types";

const CLIENTS = ["VISIONOS", "IOS", "ANDROID", "WEB"] as const;
type Client = (typeof CLIENTS)[number];

type RawFormat = {
  itag: number;
  mime_type: string;
  bitrate: number;
  width?: number;
  height?: number;
  init_range?: ByteRange;
  index_range?: ByteRange;
  url?: string;
  has_video: boolean;
  has_audio: boolean;
  has_text: boolean;
  decipher(player: Innertube["session"]["player"]): Promise<string>;
};

export type ExtractedStreams = {
  title: string;
  client: Client;
  media: ExtractedMedia;
  resolveUrl(format: MediaFormat): Promise<string>;
};

export function parseMimeType(value: string) {
  const [type, ...parameters] = value.split(";");
  const codecs = parameters
    .join(";")
    .match(/codecs\s*=\s*"?([^";]+)"?/i)?.[1]
    ?.trim();
  const mimeType = type?.trim();

  if (!mimeType || !codecs) return null;
  return { mimeType, codecs };
}

const toFormat = (raw: RawFormat): MediaFormat | null => {
  const parsedMime = parseMimeType(raw.mime_type);
  if (!parsedMime) return null;

  return {
    itag: raw.itag,
    ...parsedMime,
    bitrate: raw.bitrate,
    width: raw.width,
    height: raw.height,
    initRange: raw.init_range,
    indexRange: raw.index_range,
    url: raw.url || undefined,
  };
};

const extractMedia = (rawFormats: RawFormat[]) => {
  const videoFormats: MediaFormat[] = [];
  const audioFormats: MediaFormat[] = [];
  const sources = new Map<MediaFormat, RawFormat>();

  for (const raw of rawFormats) {
    const format = toFormat(raw);
    if (!format) continue;
    sources.set(format, raw);
    if (
      raw.has_video &&
      !raw.has_audio &&
      !raw.has_text &&
      raw.width &&
      raw.height
    ) {
      videoFormats.push(format);
    } else if (raw.has_audio && !raw.has_video && !raw.has_text) {
      audioFormats.push(format);
    }
  }

  const media: ExtractedMedia = { durationSeconds: 0, videoFormats, audioFormats };
  return { media, sources };
};

const failureMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

const describeStreamUrl = (value: string) => {
  try {
    const url = new URL(value);
    return {
      host: url.host,
      path: url.pathname,
      queryKeys: [...url.searchParams.keys()].sort(),
    };
  } catch {
    return { host: "unparseable", path: "", queryKeys: [] };
  }
};

export async function extractStreams(videoId: string): Promise<ExtractedStreams> {
  const failures: string[] = [];

  for (const client of CLIENTS) {
    try {
      const youtube = await Innertube.create({
        retrieve_player: true,
        generate_session_locally: false,
      });
      const info = await youtube.getBasicInfo(videoId, { client });
      const status = info.playability_status?.status;
      if (status !== "OK") {
        throw new Error(
          `playability status ${status ?? "unknown"}${info.playability_status?.reason ? ` (${info.playability_status.reason})` : ""}`,
        );
      }
      if (info.basic_info.is_live) {
        throw new Error("live streams are not supported by this spike");
      }

      const { media, sources } = extractMedia(info.streaming_data?.adaptive_formats ?? []);
      media.durationSeconds = info.basic_info.duration ?? 0;
      const selection = selectFormats(media);
      const urls = new Map<MediaFormat, string>();

      const resolveUrl = async (format: MediaFormat) => {
        const cached = urls.get(format);
        if (cached) return cached;

        // Keep the URL and byte ranges from the same player response.
        const source = sources.get(format);
        if (!source) throw new Error(`Unknown stream format ${format.itag}.`);
        const url = await source.decipher(youtube.session.player);
        if (!url) {
          throw new Error(`No stream URL returned for format ${format.itag}.`);
        }
        console.info("[spike] stream URL resolved", {
          client,
          itag: format.itag,
          mimeType: format.mimeType,
          codecs: format.codecs,
          ...describeStreamUrl(url),
        });
        urls.set(format, url);
        return url;
      };

      await resolveUrl(selection.qualities[0]!.format);
      await resolveUrl(selection.audio);

      return {
        title: info.basic_info.title ?? videoId,
        client,
        media,
        resolveUrl,
      };
    } catch (error) {
      failures.push(`${client}: ${failureMessage(error)}`);
    }
  }

  throw new Error(
    `Could not resolve streams for ${videoId}. ${failures.join(" | ")}`,
  );
}
