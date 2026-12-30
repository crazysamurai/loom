# Settings and Preferences Specification

## Problem Statement

waves currently derives its theme from the system, hard-codes feed and subscription limits, and has no user-facing Settings destination. Users cannot persist their preferred theme, choose feed limits, understand whether a failure is caused by their device or YouTube, or reach an About destination.

## Solution

Add Settings as the third visible tab after Feed and Channels. Settings owns a versioned local preferences object containing videos per channel, default duration, theme, maximum duration, and maximum channels. Preferences are hydrated before the main tabs render, apply immediately after successful persistence, and preserve existing channels and cached feed content.

Expose one settings domain boundary for preference defaults, persistence, validation, duration-option construction, theme selection, feed preference reads, and network-status orchestration. The existing feed, Channels, navigation, and visual components consume that boundary. Settings performs fresh device and YouTube checks whenever it gains focus and supports retry.

## User Stories

1. As a waves user, I want Settings to appear as the third bottom-navigation tab, so that I can find preferences in a predictable place.
2. As a waves user, I want the visible tabs labeled Feed, Channels, and Settings, so that navigation reflects the product language.
3. As a waves user, I want Settings available even when I have no subscribed channels, so that I can configure the app before adding channels.
4. As an existing waves user, I want first-launch settings to use the documented defaults, so that upgrading does not change my existing behavior unexpectedly.
5. As an existing waves user, I want existing channels and cached feed content preserved when settings are introduced, so that configuration does not destroy my data.
6. As a waves user, I want the app to load preferences before showing the main tabs, so that I do not see a flash of the wrong theme or default values.
7. As a waves user, I want to choose between Light and Dark themes, so that the app matches my preference rather than automatically following the system.
8. As a waves user, I want my selected theme persisted across launches, so that I do not have to reselect it.
9. As a first-time waves user, I want the system theme to seed my initial theme, so that the first launch looks familiar.
10. As a waves user, I want theme changes to update every page, component, navigation surface, and status-bar presentation immediately, so that the app does not look visually inconsistent.
11. As a waves user, I want to configure videos per channel from 5 through 15, so that I control how much recent content each subscribed channel contributes.
12. As a waves user, I want the default videos-per-channel value to remain 10 unless I change it, so that current behavior is preserved.
13. As a waves user, I want changing videos per channel not to trigger an unexpected network request, so that settings changes do not consume data or surprise me.
14. As a waves user, I want the new videos-per-channel value applied on the next actual YouTube refresh, so that cached content remains available until refresh.
15. As a waves user, I want the configured videos-per-channel value applied per subscribed channel, so that the total feed is not incorrectly truncated after aggregation.
16. As a waves user, I want to choose a saved default duration from the available filter options, so that Feed opens with my preferred duration.
17. As a waves user, I want the default duration to start at 20 minutes, so that existing behavior is preserved.
18. As a waves user, I want temporary changes to the Feed duration filter not to overwrite my saved default, so that browsing does not silently change my preference.
19. As a waves user, I want to configure the maximum duration from 90, 100, 120, 140, 160, or 180 minutes, so that the feed can include longer videos when I choose.
20. As a waves user, I want the duration filter to retain 10, 20, 30, 45, and 60 minutes plus the configured maximum, so that existing choices remain available.
21. As a waves user, I want to be prevented from setting maximum duration below my saved default, so that the saved filter value always remains valid.
22. As a waves user, I want an inline explanation when maximum-duration validation fails, so that I know to lower the default duration first.
23. As a waves user, I want an active Feed filter above a newly lowered maximum clamped to that maximum, so that the visible filter never exposes an invalid option.
24. As a waves user, I want to configure maximum channels from 1 through 15, so that I can control the size of my subscribed-channel collection.
25. As a waves user, I want the default maximum channels value to remain 12, so that existing behavior is preserved.
26. As a waves user, I want a reduction below my current subscribed-channel count rejected, so that changing a preference never removes channels.
27. As a waves user, I want an inline explanation when the channel-limit validation fails, so that I know to remove channels first.
28. As a waves user, I want to reduce the maximum exactly to my current channel count, so that the boundary value is accepted.
29. As a waves user, I want compact steppers for integer preferences, so that numeric settings are quick to adjust.
30. As a waves user, I want steppers to stop at their allowed boundaries, so that ordinary range errors cannot be entered.
31. As a waves user, I want valid preference changes visible immediately after successful persistence, so that the screen reflects durable state.
32. As a waves user, I want a persistence failure to restore the prior value and show an error, so that the UI does not claim an unsaved change succeeded.
33. As a waves user, I want malformed stored preferences to fall back independently by field, so that one bad value does not discard valid settings.
34. As a waves user, I want Settings to show device connectivity separately from YouTube API availability, so that I can understand the source of a connection problem.
35. As a waves user, I want each status to show Checking…, Available, or Unavailable, so that loading and failure states are clear.
36. As a waves user, I want checks to run whenever Settings gains focus, so that displayed statuses are fresh.
37. As a waves user, I want a Check again action, so that I can retry without leaving Settings.
38. As a waves user, I want the device check to run before the YouTube check, so that API status is interpreted in the context of connectivity.
39. As a waves user, I want the YouTube request skipped when device connectivity is unavailable, so that waves avoids a known-doomed API request.
40. As a waves user, I want YouTube marked Unavailable when its check is skipped because the device is offline, so that both status rows remain complete.
41. As a waves user, I want offline-dependent API status to show device-network guidance, so that the message gives me an actionable next step.
42. As a waves user, I want an actual YouTube failure to say to try again later, so that API failures are distinguished from device failures.
43. As a waves user, I want checks to time out after a finite interval, so that Settings never remains stuck in Checking… indefinitely.
44. As a waves user, I want network failures not to disable preference controls, so that I can configure the app while offline.
45. As a waves user, I want an About link at the bottom of Settings, so that I can reach product information when it is added.
46. As a waves user, I want About to open as a separate placeholder destination with normal back navigation, so that it is distinct from Settings without requiring content now.

## Implementation Decisions

- The visible bottom-navigation order is Feed, Channels, Settings. Existing route identities may be retained while labels are updated.
- A single versioned local preferences object owns all five settings. Missing or malformed fields fall back independently to defaults.
- The settings domain boundary is the primary test seam. It coordinates local persistence, validation, duration options, theme state, feed preferences, and network checks; UI and service layers consume it.
- Preference defaults are videos per channel `10`, default duration `20`, maximum duration `90`, maximum channels `12`, and the current system theme only for the first-launch theme seed.
- Videos per channel accepts integers `5` through `15` and applies only to the next refresh that fetches from YouTube.
- Default duration accepts `[10, 20, 30, 45, 60]` plus the configured maximum duration. It is the Feed initialization value, not a live mirror of temporary slider interaction.
- Maximum duration accepts `[90, 100, 120, 140, 160, 180]`. The Feed options are `[10, 20, 30, 45, 60, maximumDuration]`.
- Maximum channels accepts integers `1` through `15`. A reduction below the current subscribed-channel count is rejected; existing channels are never deleted.
- A maximum-duration reduction below the saved default duration is rejected. Equality is valid.
- Theme has only explicit Light and Dark choices after initialization. It updates the full app and status bar immediately.
- Persistence is considered successful only after local storage succeeds. Failed writes revert the UI to the previous persisted value and expose an inline error.
- Device connectivity and YouTube API availability are represented independently as Checking…, Available, or Unavailable.
- Device connectivity is checked first. If unavailable, the YouTube request is skipped, YouTube is marked unavailable, and device-network guidance is used for the dependent status.
- Network checks run on Settings focus and via Check again, with a finite target timeout of 10 seconds.
- About is a separate placeholder route outside the bottom-navigation tabs.
- Existing channels and cached feed content are not migrated, deleted, or invalidated by settings initialization.
- Vitest is a development dependency and `npm test` runs the test suite.

## Testing Decisions

- Tests verify observable domain behavior through the settings boundary: defaults, persistence, malformed-value fallback, range validation, cross-setting validation, duration-option construction, feed-limit propagation, and network outcomes.
- Tests should use fake local storage and controlled network adapters rather than asserting React implementation details.
- Network tests cover Checking…, success, direct failure, timeout, device-unavailable short-circuiting, retry, and independent status presentation.
- Integration tests cover navigation labels/order, theme propagation, feed initialization, channel-limit enforcement, About navigation, and settings usability during network failure where the Expo test environment supports them.
- Manual/device verification remains necessary for native status-bar presentation, focus lifecycle behavior, visual theme propagation, persistence across app restarts, pull-to-refresh behavior, and supported-device network conditions.
- Existing code has no test suite or comparable testing prior art; Vitest setup is therefore part of this feature rather than an extension of existing conventions.
- Tests must assert external behavior and contracts, not private component state or exact implementation structure.

## Out of Scope

- A System theme option in the Settings UI after initial theme seeding.
- Full About content, legal text, credits, or external links.
- Automatic deletion, trimming, or migration of subscribed channels.
- Automatic feed refresh whenever a preference changes.
- Changing feed cache expiry semantics.
- User accounts, server-side synchronization, or cross-device settings synchronization.
- New network diagnostics beyond device connectivity and waves’ YouTube API request.

## Further Notes

- The current implementation still derives theme from the system, hard-codes the per-channel request limit and channel maximum, and keeps the Settings route hidden; implementation work must replace those behaviors through the settings boundary.
- The existing network-status service is the starting adapter for device connectivity and YouTube API checks, but its boolean results need orchestration into the three-state status model and timeout behavior described here.
- The existing deletion of the Settings route file is treated as current repository state; the feature recreates the visible route as part of implementation.
- The approved design is also recorded in the project glossary and ADR for future terminology and architectural context.
