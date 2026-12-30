import type { Channel } from "../storage/channels";
import type { Video } from "../services/ytService";
import {
  fetchPlaylistItemsPage,
  type PlaylistItemsChannel,
} from "./fetchPlaylistItemsPage";
import { PAGE_SIZE } from "./pageSize";

export const UPLOADS_PAGE_SIZE = PAGE_SIZE;

export type UploadsChannel = Pick<
  Channel,
  "uploadsPlaylistId" | "image" | "handle"
>;

export type UploadsPage = {
  videos: Video[];
  nextPageToken: string | null;
};

const UPLOADS_MESSAGES = {
  network: "Network error, failed to fetch uploads",
  api: "Unable to fetch uploads",
};

function newestFirst(left: Video, right: Video) {
  const difference =
    Date.parse(right.publishedAt) - Date.parse(left.publishedAt);
  return Number.isNaN(difference) ? 0 : difference;
}

export async function fetchUploadsPage(
  channel: UploadsChannel,
  limit = UPLOADS_PAGE_SIZE,
  pageToken?: string,
): Promise<UploadsPage> {
  if (!channel.uploadsPlaylistId) {
    throw new Error("Unable to fetch uploads");
  }

  const page = await fetchPlaylistItemsPage(
    channel.uploadsPlaylistId,
    channel as PlaylistItemsChannel,
    { limit, pageToken, messages: UPLOADS_MESSAGES },
  );
  const videos = [...page.videos].sort(newestFirst);
  return { videos, nextPageToken: page.nextPageToken };
}
