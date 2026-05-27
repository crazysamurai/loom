const DURATION_REGEX = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/;

export function formatDuration(isoDuration?: string | null) {
  if (!isoDuration) return "0:00";

  const match = isoDuration.match(DURATION_REGEX);

  if (!match) return "0:00";

  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);

  // if video has hours
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  // normal mm:ss format
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function getDurationSeconds(isoDuration?: string | null) {
  if (!isoDuration) return 0;

  const match = isoDuration.match(DURATION_REGEX);

  if (!match) return 0;

  const hours = Number(match[1] || 0);

  const minutes = Number(match[2] || 0);

  const seconds = Number(match[3] || 0);

  return hours * 3600 + minutes * 60 + seconds;
}
