# Settings Page

Settings is the third visible tab after Feed and Channels. It provides five locally persisted preferences:

- Videos per channel: integer `5`–`15`, default `10`.
- Default duration: one of `10, 20, 30, 45, 60` plus the configured maximum, default `20`.
- Theme: explicit Light or Dark, seeded from the system theme on first launch only.
- Maximum duration: one of `90, 100, 120, 140, 160, 180`, default `90`.
- Maximum channels: integer `1`–`15`, default `12`.

Changes apply immediately after persistence. They do not trigger an unexpected feed request; the video limit applies to the next refresh that fetches from YouTube. Lowering the channel maximum never removes channels, and lowering the duration maximum below the saved default is rejected.

The page performs fresh device and YouTube checks whenever it gains focus and provides a retry action. If device connectivity is unavailable, the YouTube check is skipped and both statuses are shown as unavailable with device-network guidance. Network checks have a finite timeout and never block the other settings.

The page links to a separate placeholder About route outside the tab bar.
