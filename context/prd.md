# Product Requirements Document: Settings and Preferences

## Overview

Loom needs a Settings page where users can control feed limits, duration preferences, subscription limits, and the app theme. Settings must be accessible as the third tab in the bottom navigation and changes must apply immediately and persist across app launches.

## Goals

- Give users control over the main feed and subscription limits.
- Allow users to choose a stable Light or Dark app theme.
- Make connection problems understandable through independent device and YouTube API status checks.
- Preserve existing behavior and defaults for users who have not customized settings.

## User Requirements

### Navigation

- The bottom tab order must be Feed, Channels, Settings.
- Settings must be accessible as a normal visible tab.
- Settings must link to a separate About page at the bottom.
- The About page is a placeholder destination for now and does not need full content.

### Preferences

All preference changes apply immediately after successful local persistence. Persist all five preferences as one versioned settings object; missing or malformed fields fall back independently to their defaults. Load settings before rendering the main tabs so the app does not flash the wrong theme or defaults.

| Preference | Allowed values | Default | Behavior |
| --- | --- | --- | --- |
| Videos per channel | Any integer from 5 through 15 | 10 | Controls how many recent uploads are fetched per subscribed channel during a feed refresh. |
| Default duration | Existing filter options: 10, 20, 30, 45, 60, plus the configured maximum | 20 minutes | Controls the initial/restored duration filter value. |
| Theme | Light or Dark | Current system theme on first launch | After selection, the explicit user choice controls the entire app and is persisted. |
| Maximum duration | 90, 100, 120, 140, 160, or 180 minutes | 90 minutes | Replaces the final maximum option in the duration filter. Existing lower options remain unchanged. |
| Maximum channels | Any integer from 1 through 15 | 12 | Controls the maximum number of subscribed channels that may be added. |

#### Preference validation

- If the user tries to reduce the maximum channel count below the number of currently subscribed channels, reject the change, retain the previous value, and show an error telling the user to remove channels first.
- If the user tries to reduce the maximum duration below the selected default duration, reject the change, retain the previous value, and tell the user to lower the default duration first.
- Reducing the maximum channel count must never remove existing channels.

### Feed behavior

- The configured videos-per-channel value must be used on the next feed refresh.
- Changing the value must not trigger an unexpected network request.
- Cached feed content remains available until the next normal or manual feed refresh.
- A refresh that fetches from YouTube uses the configured value as the per-channel request limit; it does not limit the combined feed after aggregation.
- The feed’s initial duration filter value must come from the persisted default duration.
- The duration filter must retain `[10, 20, 30, 45, 60]` and use the configured maximum as its final option. For example, with a 140-minute maximum, options are `[10, 20, 30, 45, 60, 140]`.

### Theme behavior

- The app must support only explicit Light and Dark choices; no System option is needed in the UI.
- The selected theme must update immediately across all pages, components, navigation, and status-bar presentation.
- On first launch only, the current system theme may determine the initial default.

### Network status

The Settings page must perform fresh checks whenever it is loaded or gains focus. It must show separate status results for:

1. The device internet connection.
2. The YouTube API used by Loom.

Each check must support these states:

- `Checking…` while the request is running.
- `Available` on success.
- `Unavailable` on failure.

Checks must time out after a short finite interval (10 seconds is the target) rather than remaining in `Checking…` indefinitely. The device check runs first; the YouTube request runs only when device connectivity is available.

Failure guidance:

- Device internet failure: tell the user to check the device’s network settings.
- YouTube API failure: tell the user to try again later.
- If the device check is unavailable, skip the YouTube request and mark the YouTube API as unavailable too; in this dependent case, show device-network guidance.

The page must include a “Check again” action. A failed check must not prevent users from changing other settings.

## User Experience

- Use compact stepper controls for integer preferences.
- Use selectable rows for duration preferences.
- Use a two-state Light/Dark toggle for the theme.
- Show validation errors near the affected setting.
- Keep settings usable while network checks are loading or unavailable.

## Acceptance Criteria

- A user can open Settings from the third tab.
- Existing defaults are shown on first launch.
- Every valid setting change is visible immediately and remains after restarting the app.
- Video fetches use the configured per-channel limit after the next refresh.
- The filter uses the configured default duration and maximum-duration option.
- A user cannot reduce the channel limit below the current subscription count.
- A user cannot reduce the maximum duration below the selected default duration.
- Existing subscriptions are never deleted by changing settings.
- Switching theme updates the complete app immediately and persists.
- Settings performs fresh device/API checks on each visit and supports retry.
- Device and API failures display different guidance messages.
- The About link opens a separate placeholder page.

## Verification Requirements

- Install Vitest as a development dependency and add focused coverage for preference defaults, persistence, malformed-value fallback, range validation, duration-option construction, feed-limit propagation, and network-check outcomes.
- Run TypeScript validation and the relevant Expo checks/build path.
- Manually verify navigation, persistence, theme propagation, validation errors, refresh behavior, and network status states on a supported device or emulator.

## Out of Scope

- Full About-page content, legal text, credits, or external links.
- A System theme option after the initial default is selected.
- Automatic deletion or migration of existing subscribed channels.
- Automatic feed refresh whenever a preference changes.
