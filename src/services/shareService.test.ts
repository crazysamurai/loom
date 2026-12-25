import { vi, expect, it } from "vitest";
import { shareHandler } from "./shareService";
import { Share } from "react-native";
import { Video } from "./ytService";

const video: Video = {
  id: "dQw4w9WgXcQ",
  channelId: 1,
  avatar: "https://yt3.googleusercontent.com/avatar.jpg",
  title: "Sample video title",
  thumbnail: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
  publishedAt: "2026-08-01T12:00:00Z",
  publishedAtFormatted: "Aug 1",
  channelTitle: "Example Channel",
  duration: "PT3M45S",
  formattedDuration: "3:45",
  durationSeconds: 225,
};

vi.mock("react-native", () => ({
  Share: { share: vi.fn() },
  Platform: { OS: "android" },
}));

it("shares the video's watch link", async () => {
  await shareHandler(video);
  expect(Share.share).toHaveBeenCalledWith({
    message: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    title: "Sample video title",
  });
});
