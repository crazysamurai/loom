const BOT_CHECK_MESSAGE = /not a bot/i;

export function isYouTubeBotCheckError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return BOT_CHECK_MESSAGE.test(message);
}
