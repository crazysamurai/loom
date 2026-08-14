# 03 — Maximum subscribed channels

**What to build:** Users can configure the maximum number of subscribed channels from 1–15. Channels enforces the configured value, rejects reductions below the current count, accepts equality, and never removes existing channels.

**Blocked by:** 01 — Settings foundation, hydration, and explicit theme

**Status:** ready-for-agent

- [ ] Maximum channels accepts integers from 1 through 15 and uses 12 by default.
- [ ] Adding a subscribed channel is rejected when the configured maximum has been reached.
- [ ] Reducing the maximum below the current subscribed-channel count is rejected with inline guidance to remove channels first.
- [ ] Reducing the maximum to exactly the current subscribed-channel count is accepted.
- [ ] Changing the maximum never removes existing subscribed channels.
- [ ] Focused Vitest coverage verifies boundaries, persistence, and cross-setting channel-count validation.
