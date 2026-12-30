export type ThemePreference = "light" | "dark";
export type Preferences = {
  version: 1;
  videosPerChannel: number;
  defaultDuration: number;
  maximumDuration: number;
  maximumChannels: number;
  theme: ThemePreference;
  dataSaver: boolean;
};
export type PreferenceStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};
export type PreferenceParseResult =
  | { status: "valid"; preferences: Preferences }
  | { status: "missing" | "invalid"; preferences: Preferences };

export const PREFERENCES_KEY = "preferences";
export const DEFAULT_PREFERENCES: Preferences = {
  version: 1,
  videosPerChannel: 10,
  defaultDuration: 90,
  maximumDuration: 90,
  maximumChannels: 12,
  theme: "light",
  dataSaver: false,
};
const MAXIMUM_DURATIONS = [90, 100, 120, 140, 160, 180];
const BASE_DURATIONS = [10, 20, 30, 45, 60];

export function defaultsFor(
  systemTheme: ThemePreference = "light",
): Preferences {
  return { ...DEFAULT_PREFERENCES, theme: systemTheme };
}
function validTheme(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark";
}
function integerInRange(
  value: unknown,
  min: number,
  max: number,
): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
  );
}

export function getDurationOptions(maximumDuration: number) {
  return [...BASE_DURATIONS, maximumDuration].filter(
    (value, index, values) => values.indexOf(value) === index,
  );
}

export function parsePreferences(
  value: string | null,
  systemTheme: ThemePreference = "light",
): PreferenceParseResult {
  const fallback = defaultsFor(systemTheme);
  if (value === null) return { status: "missing", preferences: fallback };
  try {
    const source = JSON.parse(value) as Record<string, unknown>;
    if (!source || typeof source !== "object" || Array.isArray(source)) {
      return { status: "invalid", preferences: fallback };
    }
    const maximumDuration = MAXIMUM_DURATIONS.includes(
      source.maximumDuration as number,
    )
      ? (source.maximumDuration as number)
      : fallback.maximumDuration;
    const defaultDuration =
      typeof source.defaultDuration === "number" &&
      getDurationOptions(maximumDuration).includes(source.defaultDuration)
        ? source.defaultDuration
        : fallback.defaultDuration;
    const complete =
      source.version === 1 &&
      integerInRange(source.videosPerChannel, 5, 15) &&
      MAXIMUM_DURATIONS.includes(source.maximumDuration as number) &&
      integerInRange(source.maximumChannels, 1, 15) &&
      validTheme(source.theme) &&
      typeof source.dataSaver === "boolean" &&
      typeof source.defaultDuration === "number" &&
      getDurationOptions(source.maximumDuration as number).includes(
        source.defaultDuration,
      );
    return {
      status: complete ? "valid" : "invalid",
      preferences: {
        version: 1,
        videosPerChannel: integerInRange(source.videosPerChannel, 5, 15)
          ? source.videosPerChannel
          : fallback.videosPerChannel,
        defaultDuration,
        maximumDuration,
        maximumChannels: integerInRange(source.maximumChannels, 1, 15)
          ? source.maximumChannels
          : fallback.maximumChannels,
        theme: validTheme(source.theme) ? source.theme : fallback.theme,
        dataSaver:
          typeof source.dataSaver === "boolean"
            ? source.dataSaver
            : fallback.dataSaver,
      },
    };
  } catch {
    return { status: "invalid", preferences: fallback };
  }
}
export async function loadPreferences(
  storage: PreferenceStorage,
  systemTheme: ThemePreference = "light",
) {
  const parsed = parsePreferences(
    await storage.getItem(PREFERENCES_KEY),
    systemTheme,
  );
  if (parsed.status === "missing") {
    await savePreferences(storage, parsed.preferences);
  } else if (parsed.status === "invalid") {
    try {
      await savePreferences(storage, parsed.preferences);
    } catch {
      // Use the repaired preferences for this session if storage is unavailable.
    }
  }
  return parsed.preferences;
}
export async function savePreferences(
  storage: PreferenceStorage,
  preferences: Preferences,
) {
  await storage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
}

export function createPreferenceUpdateQueue(
  initialPreferences: Preferences,
  save: (preferences: Preferences) => Promise<void>,
  publish: (preferences: Preferences) => void,
) {
  let latestPreferences = initialPreferences;
  let queue = Promise.resolve<string | null>(null);

  function updatePreferences(
    change: Partial<Preferences>,
    channelCount = 0,
  ): Promise<string | null> {
    const operation = queue.then(async () => {
      const error = validatePreferenceChange(
        latestPreferences,
        change,
        channelCount,
      );
      if (error) return error;

      const next = normalizePreferenceChange(latestPreferences, change);
      try {
        await save(next);
        latestPreferences = next;
        publish(next);
        return null;
      } catch {
        return "Could not save your preference. Please try again.";
      }
    });
    queue = operation.then(
      () => null,
      () => null,
    );
    return operation;
  }

  return {
    updatePreferences,
    setLatestPreferences(preferences: Preferences) {
      latestPreferences = preferences;
    },
  };
}

function normalizePreferenceChange(
  preferences: Preferences,
  change: Partial<Preferences>,
): Preferences {
  const next = { ...preferences, ...change };
  if (
    change.maximumDuration !== undefined &&
    change.defaultDuration === undefined &&
    !getDurationOptions(next.maximumDuration).includes(next.defaultDuration)
  ) {
    next.defaultDuration = next.maximumDuration;
  }
  return next;
}

export function validatePreferenceChange(
  preferences: Preferences,
  change: Partial<Preferences>,
  channelCount = 0,
): string | null {
  const next = normalizePreferenceChange(preferences, change);
  if (!integerInRange(next.videosPerChannel, 5, 15))
    return "Videos per channel must be between 5 and 15.";
  if (!MAXIMUM_DURATIONS.includes(next.maximumDuration))
    return "Maximum duration is not available.";
  if (!getDurationOptions(next.maximumDuration).includes(next.defaultDuration))
    return "Maximum duration must include the saved default duration.";
  if (!integerInRange(next.maximumChannels, 1, 15))
    return "Maximum channels must be between 1 and 15.";
  if (next.maximumChannels < channelCount)
    return `Maximum channels cannot be below your ${channelCount} subscribed channels. Remove channels first.`;
  if (!validTheme(next.theme)) return "Theme must be Light or Dark.";
  if (typeof next.dataSaver !== "boolean")
    return "Data saver must be On or Off.";
  return null;
}
export function themeFromSystem(
  scheme: "light" | "dark" | null | undefined,
): ThemePreference {
  return scheme === "dark" ? "dark" : "light";
}
