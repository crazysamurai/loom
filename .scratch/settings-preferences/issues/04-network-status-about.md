# 04 — Network status and About navigation

**What to build:** Settings performs fresh device/API checks on focus and retry, with timeout handling and independent statuses. When device connectivity is unavailable, the API check is skipped and both statuses show the appropriate device guidance. About opens as a separate placeholder destination.

**Blocked by:** 01 — Settings foundation, hydration, and explicit theme

**Status:** ready-for-agent

- [ ] Device connectivity and YouTube API availability each display Checking…, Available, or Unavailable.
- [ ] Checks run whenever Settings gains focus and when the user selects Check again.
- [ ] The device check runs before the YouTube check.
- [ ] If device connectivity is unavailable, the YouTube request is skipped, YouTube is marked unavailable, and device-network guidance is shown.
- [ ] A direct YouTube failure shows try-again-later guidance.
- [ ] Each check reaches a terminal result after the finite timeout and network failures do not disable preference controls.
- [ ] The About link opens a separate placeholder destination with normal back navigation.
- [ ] Focused Vitest coverage verifies success, failure, timeout, retry, and device-unavailable short-circuit behavior.
