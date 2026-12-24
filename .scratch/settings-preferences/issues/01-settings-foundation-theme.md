# 01 — Settings foundation, hydration, and explicit theme

**What to build:** Users can open a visible third Settings tab, and the app loads a versioned preferences object before rendering. Light/Dark selection persists and updates the complete app, navigation, and status bar. Existing users receive safe defaults without losing channels or cached feed content.

**Blocked by:** None — can start immediately

**Status:** ready-for-agent

- [ ] Feed, Channels, and Settings are visible in that order in bottom navigation.
- [ ] A versioned preferences object loads before the main tabs render, with independent defaults for missing or malformed values.
- [ ] Existing channels and cached feed content remain unchanged during initialization.
- [ ] Users can select Light or Dark, and the choice persists across launches.
- [ ] Theme changes propagate across pages, components, navigation, and status-bar presentation.
- [ ] Focused Vitest coverage verifies defaults, persistence, malformed-value fallback, and theme preference behavior.
