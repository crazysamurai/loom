# React Native / Expo Learning Resources

waves targets Android only. Cross-platform documentation is useful for understanding React Native APIs, but implementation and verification should focus on Android.

## Knowledge

- [Share — React Native](https://reactnative.dev/docs/share)
  The core API for this feature: `Share.share()`, the content object, platform differences. Use for: anything to do with the share sheet.
- [Platform — React Native](https://reactnative.dev/docs/platform)
  `Platform.OS`, `Platform.select()`. Use for: understanding platform checks in the existing code.
- [Mocking — Vitest](https://vitest.dev/guide/mocking)
  Cheat sheet and index of every mocking technique. Use for: picking the right `vi.mock`/`vi.spyOn` shape.
- [Mocking Modules — Vitest](https://vitest.dev/guide/mocking/modules)
  `vi.mock` with factories — replaces a whole module (e.g. `react-native`) with a fake. Use for: the share-helper test.
- [Mock Functions — Vitest](https://vitest.dev/guide/learn/mock-functions)
  Hands-on tutorial for `vi.fn`, `vi.spyOn`, `vi.mock`. Use for: the conceptual grounding before writing mocks.

## Wisdom (Communities)

- None yet. The user hasn't opted in to any community — check before proposing one. Good candidates later: Expo's official Discord, r/reactnative.

## Gaps

- No single high-trust, current guide for sharing text specifically inside Expo (Expo delegates to RN's `Share`). If a good one surfaces, add it here.
- The RN docs table says `url` is iOS-only but the underlying story (JS layer drops it on Android) lives in source, not docs. The cheat sheet records the behaviour; docs link goes in lessons.
