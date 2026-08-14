# 05 — Settings integration and verification

**What to build:** The complete Settings experience is verified through the settings domain boundary and supported-device checks, including persistence, malformed-value fallback, cross-setting validation, theme propagation, feed behavior, channel enforcement, network outcomes, navigation, and retry.

**Blocked by:** 02 — Feed preferences and duration filtering; 03 — Maximum subscribed channels; 04 — Network status and About navigation

**Status:** ready-for-agent

- [ ] The complete Settings flow passes TypeScript validation and the relevant Expo checks/build path.
- [ ] End-to-end verification confirms navigation order, persistence across restart, and complete theme propagation.
- [ ] End-to-end verification confirms feed refresh semantics, duration filtering, channel-limit enforcement, and preservation of existing subscriptions.
- [ ] End-to-end verification confirms focus checks, retry, timeout, offline short-circuiting, and distinct guidance.
- [ ] Vitest runs successfully through the project test command with focused coverage for the settings domain boundary.
- [ ] Manual verification is recorded for a supported device or emulator.
