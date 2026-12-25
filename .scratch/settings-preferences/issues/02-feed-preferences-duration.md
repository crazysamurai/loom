# 02 — Feed preferences and duration filtering

**What to build:** Users can configure videos per channel, saved default duration, and maximum duration. Feed restores the saved default, exposes the correct duration options, applies the per-channel limit on the next real YouTube refresh, and preserves cached content until then.

**Blocked by:** 01 — Settings foundation, hydration, and explicit theme

**Status:** ready-for-agent

- [ ] Videos per channel accepts integers from 5 through 15 and uses 10 by default.
- [ ] Default duration accepts the fixed filter values plus the configured maximum and uses 20 by default.
- [ ] Maximum duration accepts exactly 90, 100, 120, 140, 160, or 180 minutes and uses 90 by default.
- [ ] The Feed duration options retain `[10, 20, 30, 45, 60]` and append the configured maximum.
- [ ] Feed initializes from the saved default duration without persisting temporary slider changes.
- [ ] A videos-per-channel change does not trigger an immediate request and applies on the next real YouTube refresh per subscribed channel.
- [ ] Focused Vitest coverage verifies range validation, duration-option construction, persistence, and feed-limit propagation.
