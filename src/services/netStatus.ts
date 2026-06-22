process.loadEnvFile();

function envOrThrow(key: string) {
  if (process.env[key]) return process.env[key];
  else throw new Error(`missing environment variable ${key}`);
}

const API_KEY = envOrThrow("EXPO_PUBLIC_YOUTUBE_API_KEY");

export async function networkStatus() {
  const googleUrl = "https://clients3.google.com/generate_204";
  const backupUrl = "https://1.1.1.1";
  try {
    let response = await fetch(googleUrl, { method: "HEAD" });
    if (response.ok) return true;
    response = await fetch(backupUrl, { method: "HEAD" });
    if (response.ok) return true;
  } catch (err) {
    return false;
  }
}

export async function ytApiStatus() {
  const url = `https://www.googleapis.com/youtube/v3/videos?part=id&id=dQw4w9WgXcQ&key=${API_KEY}`;
  try {
    const response = await fetch(url, { method: "GET" });
    if (response.ok) return true;
  } catch (err) {
    return false;
  }
}
