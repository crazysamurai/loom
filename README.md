<p align="center">
  <img src="assets/waves-gradient/frame-0.png" alt="waves logo" width="320">
</p>

<h1 align="center">waves</h1>

<p align="center">
  Follow creators, not algorithms.
</p>

A lightweight Android-only YouTube subscription feed built with React Native and Expo.

**Platform support:** waves is an Android application. iOS, web, and other operating systems are not supported targets.

waves helps users follow their favorite YouTube channels without the distractions of the standard YouTube homepage. Instead of algorithmic recommendations, Shorts, trending videos, and endless scrolling, waves creates a clean chronological feed from channels you choose.

---

## Description

waves aggregates recent videos from the channels you choose into a single feed and provides filtering tools to help you find the content you actually want to watch.

### Features

- No login required, your data stays on your device
- Add YouTube channels you want to watch
- Unified feed from all added channels
- In-app video playback
- Duration filtering
- Channel filtering
- Auto feed refresh and Pull-to-refresh
- Feed caching to reduce API usage
- Light and dark themes
- Local storage

---

## Motivation

I wanted a simpler way to follow YouTube creators without constantly being pulled into recommendations, Shorts, and other distractions.

The app also stops you from scrolling infinitely looking for something to watch by giving you filtering options.

The goal of this project is to create a focused viewing experience where users control what appears in their feed rather than relying on recommendation algorithms.

This project also serves as a learning experience for React Native, Expo, API integration, caching strategies, mobile UI design, and application architecture.

---

## Screenshots

<p>
  <img src="screenshots/feed-dark.png" width="250">
  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
  <img src="screenshots/player-dark.png" width="250">
  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
  <img src="screenshots/channels-dark.png" width="250">
</p>

## Quick Start

### Prerequisites

- Node.js
- npm
- Expo CLI
- An Android emulator through Android Studio or a physical Android device
- YouTube Data API v3 Key

### Installation

Clone the repository:

```bash
git clone https://github.com/crazysamurai/waves.git
cd waves
```

Install dependencies:

```bash
npm install
```

Create a YouTube Data API key and configure it in the project.

Start the development server:

```bash
npx expo start --android
```

Run waves on an Android emulator or physical Android device. You can use Expo Go on Android for development.

For more info on creating and running builds I recommend you refer to [Expo docs](https://docs.expo.dev/)

---

## Usage

**Download the Android APK from the [releases](https://github.com/crazysamurai/waves/releases).**
**The app has been tested on Android 13 and later.**

### Add Channels

Navigate to the **Channels** tab and add channels you want to follow using channel handles. You can find a channel's handle on the its page on YouTube. It looks like **@ChannelHandle**. Currently the number of channels you can add is intentionally limited to 12 to stop the user from adding unlimited channels and running into the same problem as they did on YouTube.

### Browse Feed

The **Feed** tab displays videos from all subscribed channels sorted by publish date. After adding a new channel, refresh the feed page manually to fetch videos.

### Filter Videos

Use the duration slider and channel filters to narrow down the feed. The video duration filter is limited to maximum 90 minutes which is done intentionally right now to stop user from spending too much time but i might change it to infinite.

### Watch Videos

Tap any video to open the built-in player. All the recently updated videos from the same channel are also shown alongside. At the moment the app integrates YouTube's provided player so you may see ads and encounter some issues while watching videos in landscape mode. This will be resolved in upcoming updates.

### Refresh Feed

Pull down on the feed to fetch the latest uploads. The feed refreshes every 15 minutes automatically.

---

## Contributing

Contributions are welcome. Keep changes focused on Android and verify platform-specific behavior on Android. Support for iOS, web, and other operating systems is outside the project scope.

### Getting Started

1. Fork the repository
2. Create a feature branch

```bash
git checkout -b feature/my-feature
```

3. Commit your changes

```bash
git commit -m "Add my feature"
```

4. Push your branch

```bash
git push origin feature/my-feature
```

5. Open a Pull Request

Please open an issue before making large changes so we can discuss the proposed feature or improvement.

---

## Roadmap

Planned features include:

- [x] A dedicated settings page
- [ ] Export and import user data
- [ ] Playlist to Save videos
- [ ] More filtering options
- [ ] Transition from YouTube's video player to a dedicated video player
- [ ] Search

---

## License

This project is licensed under the MIT License.

---
