# Native Player Spike Specification

## Problem Statement

Loom's player embeds YouTube through `react-native-youtube-iframe`, which is limited to what YouTube's embedded player allows: ads cannot be avoided, Picture-in-Picture is unavailable, audio stops when the app is backgrounded, users cannot change video quality, and there is no way to fill the screen with the video. These limits come from the embed, not the wrapper, so replacing the wrapper with another embed library cannot solve them.

Before committing to a native player rewrite, the spike must answer one question: can Loom resolve playable YouTube streams on-device and play them through Expo's native video player while delivering those capabilities? The spike is disposable — it proves (or disproves) feasibility for a single video on Android; it is not the production player.

## Solution

Add a throwaway, unlinked spike route that plays one public YouTube video using `expo-video`. The video's separate video-only and audio-only streams are resolved on-device with `youtubei.js`, combined through a generated DASH manifest, and loaded into `expo-video`. A minimal set of on-screen controls exercises play/pause, video quality selection, Picture-in-Picture, and fill-to-fullscreen mode; background playback is observed by leaving the app. The spike is verified manually on a physical Android device, with small Vitest tests covering the pure format-selection and manifest-building logic. The existing player screen and embed remain untouched. If the spike fails, its route and dependencies are discarded.

## User Stories

1. As a Loom developer, I want the spike to live on a separate route that is not linked from the app, so that the existing feed, channel, and player experiences are unaffected while I experiment.
2. As a Loom developer, I want to open the spike directly with a video ID, so that I can test any public video without rebuilding the app.
3. As a Loom developer, I want the app to resolve direct stream URLs for the video on the device, so that playback does not depend on a server or a YouTube embed.
4. As a Loom developer, I want the extracted video-only and audio-only streams combined into a DASH manifest, so that full-quality playback has both picture and sound.
5. As a Loom developer, I want the spike to play the video with sound in `expo-video`, so that I can confirm native playback works end to end.
6. As a Loom developer, I want playback to start without a pre-roll ad, so that I can confirm the native player bypasses the embedded player's ads.
7. As a Loom developer, I want to see the available quality options and switch between at least two distinct resolutions, so that I can confirm quality selection works.
8. As a Loom developer, I want changing quality to keep the playback position and playing state, so that switching resolutions does not restart the video from the beginning.
9. As a Loom developer, I want to enter Picture-in-Picture and see the video keep playing in the floating window, so that I can confirm PiP works with the new player.
10. As a Loom developer, I want audio to keep playing after I leave the app, with working notification controls, so that I can confirm background playback works.
11. As a Loom developer, I want a fill-to-fullscreen toggle that makes the video cover the entire device screen without letterboxing, so that I can confirm the zoom/fill capability works.
12. As a Loom developer, I want clear on-screen diagnostics (extraction state, selected quality, current video track, errors), so that I can tell why a step failed without attaching a debugger.
13. As a Loom developer, I want the format-selection and manifest-generation logic covered by tests that use recorded sample data, so that regressions are caught without hitting YouTube.
14. As a Loom developer, I want the rest of Loom's test suite to stay green and the existing player to behave exactly as before, so that the spike leaves no side effects on the app.

## Implementation Decisions

- The spike is a throwaway route at `app/spike.tsx`, opened directly (for example via a deep link or by temporarily making it the initial route), never linked from the app's tabs, feed, or player. `app/player.tsx` and `react-native-youtube-iframe` remain unchanged.
- The spike accepts an optional video ID through route params and falls back to a fixed public test video, so changing the test video needs no code edit.
- `expo-video` is installed through `npx expo install expo-video`. Its config plugin is added to `app.json` with `supportsPictureInPicture: true` and `supportsBackgroundPlayback: true`. Because the config plugin changes native manifests, the spike is built and installed locally with `npx expo run:android`; Expo Go is not sufficient.
- `youtubei.js` runs inside the React Native app to fetch video info and resolve direct stream URLs, including any signature/cipher handling. No server or external binary is involved. Minimal runtime polyfills (for example text decoding) may be added if Hermes lacks something the library needs.
- Only public, normal videos are required. The format policy prefers MP4 containers with AVC video and M4A audio for Android decoder compatibility; WebM/VP9 or other formats are only a fallback when no MP4/AVC option exists.
- Quality options are the distinct resolutions available among the usable video-only formats. The default quality is the highest usable resolution, capped only if the device rejects a track.
- A DASH manifest is generated in TypeScript from the chosen video-only and audio-only representations, including absolute stream URLs and the byte ranges for initialization and index segments. The manifest is written to the app cache directory and loaded with `expo-video` using `contentType: 'dash'`. If Media3 will not load the manifest from a file, a minimal local-in-the-spike workaround (for example a tiny local server) is acceptable; the goal is to prove playback, not production infrastructure.
- `expo-video`'s `videoTrack` is read-only, so changing quality regenerates the manifest with the newly chosen video format and replaces the player source while preserving the current playback position and play state.
- The video view uses `nativeControls={false}` with a minimal custom overlay: play/pause, quality selection, Picture-in-Picture trigger, and fill-to-fullscreen toggle. PiP is triggered through `expo-video`'s Picture-in-Picture API (`startPictureInPicture()`), and the view enables `allowsPictureInPicture`.
- Fill-to-fullscreen is a toggle that expands the video to cover the device screen using `contentFit: 'cover'` (cropping as needed so there are no letterbox bars); toggling it off restores the normal contained view.
- Background playback relies on the foreground service enabled by the `supportsBackgroundPlayback` config plugin. The spike verifies that audio continues and the system media notification appears; it does not customize the notification.
- A small on-screen diagnostics panel shows extraction progress, resolved formats, selected quality, current video track, and any error message.
- Stream URLs and resolved formats are kept only for the current session and are never persisted. Resolution happens when playback starts.
- If `youtubei.js` cannot run in Hermes/React Native even with minimal polyfills, the spike stops and reports that outcome. NewPipeExtractor or another Java/native extraction module is not attempted in this spike.
- No player preferences are persisted and no settings UI is added.
- New Vitest tests cover the pure logic: choosing formats from extracted metadata and generating the DASH manifest XML from chosen formats. Fixtures are recorded/sample data; tests make no network requests.

## Testing Decisions

- Vitest tests verify format selection from sample metadata (resolution ordering, MP4/AVC and M4A preference, fallback behavior, error when no usable formats exist) and manifest generation (chosen streams referenced, video and audio representations present, initialization and index ranges included, valid XML for the sample inputs).
- Native behavior is not unit-tested; it is verified with a manual device checklist.
- The spike succeeds only if every must-pass item passes on a physical Android device built with `npx expo run:android`:
  1. The app still boots normally, and the existing embedded player still plays a video.
  2. The spike route resolves streams for a public video and displays the usable quality options.
  3. The video plays in `expo-video` with synchronized audio, and no ad plays before or during playback.
  4. At least two distinct qualities can be selected, the chosen resolution visibly and diagnostically takes effect, and playback resumes at the same position.
  5. Picture-in-Picture starts, the floating window keeps playing while other apps are used, and returning to Loom restores the player.
  6. Pressing Home (or locking the screen) keeps audio playing, and the media notification can pause and resume it.
  7. Fill-to-fullscreen fills the device screen with the video (cropped if needed, no letterboxing); toggling it off restores the contained view.
  8. The diagnostics panel reports no unexpected errors during the happy path.
- Some checks depend on the device and Android version (for example PiP and notification behavior), so results are recorded with the device model and Android version.
- Existing tests continue to pass unchanged.

## Out of Scope

- Replacing, deleting, or modifying `react-native-youtube-iframe` or the real player screen; wiring the native player into feed, channels, or navigation.
- A polished player interface — no custom scrubber, full gesture controls, animations, theming, accessibility work, or orientation locking. Only the minimal controls needed to trigger and verify the checklist are included.
- Persisting player preferences (quality, fill, PiP, background behavior) or adding any player settings UI.
- Fallback to the embedded player, retry logic, handling of expired or rejected stream URLs, and graceful failure UX beyond logging/showing diagnostics.
- NewPipeExtractor or any Java/native extraction module.
- Video edge cases: live streams, premieres, age-restricted, members-only, Shorts, playlists, multi-language/dubbed audio, and captions/subtitles.
- Other playback features: playback speed, caption tracks, audio-track selection, chapters, resume position, watch history, autoplay-next, offline downloading, caching, and preloading.
- Orientation handling in the real player.
- iOS and web verification or support.
- Performance and polish: battery/startup tuning, preloading, custom PiP actions, or notification appearance.
- README, mission, glossary, or documentation updates; cleanup tasks for removing spike code; distribution or licensing decisions.
- Comprehensive test coverage and CI changes beyond the small unit tests for format selection and manifest generation.

## Further Notes

- Known risks to settle during the spike: `youtubei.js` compatibility with Hermes/React Native; YouTube returning usable formats for the chosen client (it may require trying another client identity); Media3 loading a locally written DASH manifest; and correct audio/video synchronization from the generated manifest's byte ranges.
- Stream URLs are bound to the device's network and expire after a few hours. The spike resolves them at playback start; production behavior for expiry and re-resolution is deliberately deferred.
- NewPipe's DASH manifest approach is the reference for combining separate video-only and audio-only streams; the spike implements only the minimal subset needed for one video.
- If the spike succeeds, a follow-up spec should cover the production player screen, source abstraction with embedded fallback, settings persistence, and error recovery. If it fails, record the failure reason and remove the spike route and dependencies.
