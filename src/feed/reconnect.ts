export function shouldReloadAfterReconnect(
  wasOffline: boolean,
  isOffline: boolean,
  firstLoadPending: boolean,
): boolean {
  return wasOffline && !isOffline && firstLoadPending;
}
