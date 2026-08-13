export type ThemePreference = "light" | "dark";
export type Preferences = {
  version: 1;
  videosPerChannel: number;
  defaultDuration: number;
  maximumDuration: number;
  maximumChannels: number;
  theme: ThemePreference;
};
export type PreferenceStorage = { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void> };

export const PREFERENCES_KEY = "preferences";
export const DEFAULT_PREFERENCES: Preferences = { version: 1, videosPerChannel: 10, defaultDuration: 20, maximumDuration: 90, maximumChannels: 12, theme: "light" };
const MAXIMUM_DURATIONS = [90, 100, 120, 140, 160, 180];
const BASE_DURATIONS = [10, 20, 30, 45, 60];

export function defaultsFor(systemTheme: ThemePreference = "light"): Preferences { return { ...DEFAULT_PREFERENCES, theme: systemTheme }; }
function validTheme(value: unknown): value is ThemePreference { return value === "light" || value === "dark"; }
function integerInRange(value: unknown, min: number, max: number): value is number { return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max; }

export function getDurationOptions(maximumDuration: number) { return [...BASE_DURATIONS, maximumDuration].filter((value, index, values) => values.indexOf(value) === index); }

export function parsePreferences(value: string | null, systemTheme: ThemePreference = "light"): Preferences {
  const fallback = defaultsFor(systemTheme);
  if (!value) return fallback;
  try {
    const source = JSON.parse(value) as Record<string, unknown>;
    if (!source || typeof source !== "object") return fallback;
    const maximumDuration = MAXIMUM_DURATIONS.includes(source.maximumDuration as number) ? source.maximumDuration as number : fallback.maximumDuration;
    return {
      version: 1,
      videosPerChannel: integerInRange(source.videosPerChannel, 5, 15) ? source.videosPerChannel : fallback.videosPerChannel,
      defaultDuration: typeof source.defaultDuration === "number" && getDurationOptions(maximumDuration).includes(source.defaultDuration) ? source.defaultDuration : fallback.defaultDuration,
      maximumDuration,
      maximumChannels: integerInRange(source.maximumChannels, 1, 15) ? source.maximumChannels : fallback.maximumChannels,
      theme: validTheme(source.theme) ? source.theme : fallback.theme,
    };
  } catch { return fallback; }
}
export async function loadPreferences(storage: PreferenceStorage, systemTheme: ThemePreference = "light") { return parsePreferences(await storage.getItem(PREFERENCES_KEY), systemTheme); }
export async function savePreferences(storage: PreferenceStorage, preferences: Preferences) { await storage.setItem(PREFERENCES_KEY, JSON.stringify(preferences)); }

export function validatePreferenceChange(preferences: Preferences, change: Partial<Preferences>, channelCount = 0): string | null {
  const next = { ...preferences, ...change };
  if (!integerInRange(next.videosPerChannel, 5, 15)) return "Videos per channel must be between 5 and 15.";
  if (!MAXIMUM_DURATIONS.includes(next.maximumDuration)) return "Maximum duration is not available.";
  if (!getDurationOptions(next.maximumDuration).includes(next.defaultDuration)) return "Maximum duration must include the saved default duration.";
  if (!integerInRange(next.maximumChannels, 1, 15)) return "Maximum channels must be between 1 and 15.";
  if (next.maximumChannels < channelCount) return `Maximum channels cannot be below your ${channelCount} subscribed channels.`;
  if (!validTheme(next.theme)) return "Theme must be Light or Dark.";
  return null;
}
export function themeFromSystem(scheme: "light" | "dark" | null | undefined): ThemePreference { return scheme === "dark" ? "dark" : "light"; }
