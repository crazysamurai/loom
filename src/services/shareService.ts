import { Video } from "./ytService";
import { Share } from "react-native";

export async function shareHandler(video: Video) {
  const videoURL = `https://www.youtube.com/watch?v=${video.id}`;
  const videoTitle = video.title;
  await Share.share({ message: videoURL, title: videoTitle });
}
