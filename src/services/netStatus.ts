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
  return false;
}

export async function ytApiStatus() {
  const apiKey = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY?.trim();
  if (!apiKey) return false;

  const url = `https://www.googleapis.com/youtube/v3/videos?part=id&id=dQw4w9WgXcQ&key=${apiKey}`;
  try {
    const response = await fetch(url, { method: "GET" });
    if (response.ok) return true;
  } catch (err) {
    return false;
  }
  return false;
}
