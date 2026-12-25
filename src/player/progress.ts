export function timeToProgress(seconds: number, durationSeconds: number) {
  if (
    !Number.isFinite(seconds) ||
    !Number.isFinite(durationSeconds) ||
    durationSeconds <= 0
  ) {
    return 0;
  }
  return Math.min(1, Math.max(0, seconds / durationSeconds));
}

export function bufferedProgress(
  bufferedPositionSeconds: number,
  durationSeconds: number,
) {
  return timeToProgress(bufferedPositionSeconds, durationSeconds);
}
