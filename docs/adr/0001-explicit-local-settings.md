# Use Explicit Local Settings for Feed and Theme Preferences

waves will store the five settings as one versioned local preferences object and hydrate it before rendering the main tabs. Theme choice becomes explicit Light or Dark after first launch, and preference changes do not trigger feed refreshes; this preserves cached content and avoids surprising network usage while keeping user intent stable across launches.

## Considered Options

- Continue deriving theme from the system and keep feed controls in screen state: rejected because choices would not persist and theme changes would remain outside user control.
- Trigger a refresh whenever a feed-related preference changes: rejected because it creates unexpected network requests and discards the value of cached content.
