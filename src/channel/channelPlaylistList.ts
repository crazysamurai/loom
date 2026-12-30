import type { ChannelPlaylist } from "./fetchChannelPlaylistsPage";

export function mergePlaylistPages(
  current: readonly ChannelPlaylist[],
  incoming: readonly ChannelPlaylist[],
): ChannelPlaylist[] {
  const merged = [...current];
  const indexById = new Map(
    merged.map((playlist, index) => [playlist.id, index]),
  );
  for (const playlist of incoming) {
    const existingIndex = indexById.get(playlist.id);
    if (existingIndex !== undefined) {
      merged[existingIndex] = playlist;
    } else {
      indexById.set(playlist.id, merged.length);
      merged.push(playlist);
    }
  }
  return merged;
}
