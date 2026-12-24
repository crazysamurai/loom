# Teaching notes

- **Rhythm:** short lesson before each issue → on-demand Q&A during the build → debrief + learning records after.
- **Never write the app code for them.** Answer questions and teach; show code only when asked.
- **Level:** fairly new to React Native, Expo, TypeScript, testing. Start from fundamentals, but Loom itself is the best context — teach against the real code.
- **Android-first:** they care about the Android share sheet specifically. iOS stays compatible but is not a target.
- **Verified facts over assumptions:** RN's `Share.share()` ignores `url` on Android (dropped in JS layer, `Share.js`); Android reads only `title`/`message`. Link-only payload → put the URL in `message`.
- Learning records after each session set the zone for the next issue.
- Reference doc + shared stylesheet already exist — reuse them in every lesson.
