export type PlaylistContext = {
  id: string;
  title: string;
};

function firstParam(value: unknown): string | undefined {
  if (Array.isArray(value)) {
    return typeof value[0] === "string" ? value[0] : undefined;
  }
  return typeof value === "string" ? value : undefined;
}

export function parsePlaylistContext(
  playlistId: unknown,
  playlistTitle?: unknown,
): PlaylistContext | null {
  const id = firstParam(playlistId)?.trim();
  if (!id) return null;
  const title = firstParam(playlistTitle);
  return { id, title: title ?? "" };
}

export function samePlaylistContext(
  left: PlaylistContext | null,
  right: PlaylistContext | null,
): boolean {
  if (left === right) return true;
  if (!left || !right) return false;
  return left.id === right.id && left.title === right.title;
}
