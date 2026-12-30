import { File, Paths } from "expo-file-system";

let sequence = 0;

export function writeManifestFile(xml: string, videoId: string) {
  const safeVideoId = videoId.replace(/[^a-zA-Z0-9_-]/g, "");
  const file = new File(
    Paths.cache,
    `waves-player-${safeVideoId}-${Date.now()}-${sequence++}.mpd`,
  );
  file.create({ overwrite: true });
  file.write(xml);
  return file;
}

export function removeManifestFile(file: File) {
  try {
    if (file.exists) file.delete();
  } catch {
    // The cache file is disposable; cleanup failures do not affect playback.
  }
}
