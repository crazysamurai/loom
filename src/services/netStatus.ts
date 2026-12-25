import { getNetworkStateAsync } from "expo-network";

export type NetworkStatus = "Checking…" | "Available" | "Unavailable";

export const DEVICE_NETWORK_GUIDANCE =
  "Check your device’s network settings and try again.";
export const YOUTUBE_NETWORK_GUIDANCE =
  "YouTube API is unavailable. Please try again later.";

export type NetworkCheckResult = {
  device: {
    status: Exclude<NetworkStatus, "Checking…">;
    guidance?: string;
  };
  youtube: {
    status: Exclude<NetworkStatus, "Checking…">;
    guidance?: string;
  };
};

export type NetworkChecks = {
  device: () => Promise<boolean>;
  youtube: () => Promise<boolean>;
};

export async function withTimeout<T>(task: Promise<T>, timeout = 10_000) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      task,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), timeout);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

export async function checkNetworkStatus(
  checks: NetworkChecks = {
    device: async () =>
      (await getNetworkStateAsync()).isInternetReachable === true,
    youtube: ytApiStatus,
  },
  timeout = 10_000,
): Promise<NetworkCheckResult> {
  let deviceAvailable = false;
  try {
    deviceAvailable = await withTimeout(checks.device(), timeout);
  } catch {
    deviceAvailable = false;
  }

  if (!deviceAvailable) {
    return {
      device: {
        status: "Unavailable",
        guidance: DEVICE_NETWORK_GUIDANCE,
      },
      youtube: {
        status: "Unavailable",
        guidance: DEVICE_NETWORK_GUIDANCE,
      },
    };
  }

  try {
    const youtubeAvailable = await withTimeout(checks.youtube(), timeout);
    return {
      device: { status: "Available" },
      youtube: {
        status: youtubeAvailable ? "Available" : "Unavailable",
        ...(youtubeAvailable ? {} : { guidance: YOUTUBE_NETWORK_GUIDANCE }),
      },
    };
  } catch {
    return {
      device: { status: "Available" },
      youtube: {
        status: "Unavailable",
        guidance: YOUTUBE_NETWORK_GUIDANCE,
      },
    };
  }
}

export async function networkStatus() {
  const googleUrl = "https://clients3.google.com/generate_204";
  const backupUrl = "https://1.1.1.1";
  try {
    let response = await fetch(googleUrl, { method: "HEAD" });
    if (response.ok) return true;
    response = await fetch(backupUrl, { method: "HEAD" });
    if (response.ok) return true;
  } catch (err) {
    return false;
  }
  return false;
}

export async function ytApiStatus() {
  const apiKey = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY?.trim();
  if (!apiKey) return false;

  const url = `https://www.googleapis.com/youtube/v3/videos?part=id&id=dQw4w9WgXcQ&key=${apiKey}`;
  try {
    const response = await fetch(url, { method: "GET" });
    if (response.ok) return true;
  } catch (err) {
    return false;
  }
  return false;
}
