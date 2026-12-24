const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { parseArgs } = require("node:util");

const directory = path.join(__dirname, "..", ".spike-dash-fixture");
const port = 8765;
const origin = `http://127.0.0.1:${port}`;

function command(program, args) {
  const result = spawnSync(program, args, { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
  if (result.error && result.status !== 0) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr || `${program} failed`);
  return result.stdout;
}

// Read the top-level MP4 boxes. SegmentBase points at the global sidx box.
function findRanges(file) {
  const descriptor = fs.openSync(file, "r");
  try {
    const length = fs.fstatSync(descriptor).size;
    const header = Buffer.alloc(16);
    let offset = 0;
    while (offset + 8 <= length) {
      if (fs.readSync(descriptor, header, 0, 8, offset) !== 8) break;
      let size = header.readUInt32BE(0);
      const type = header.toString("ascii", 4, 8);
      if (size === 1) {
        if (fs.readSync(descriptor, header, 8, 8, offset + 8) !== 8) break;
        size = Number(header.readBigUInt64BE(8));
      }
      if (size < 8 || !Number.isSafeInteger(size) || offset + size > length) break;
      if (type === "sidx" && offset > 0) {
        return { initRange: { start: 0, end: offset - 1 }, indexRange: { start: offset, end: offset + size - 1 } };
      }
      offset += size;
    }
    throw new Error(`No global sidx found in ${path.basename(file)}.`);
  } finally {
    fs.closeSync(descriptor);
  }
}

function parseRange(value, length) {
  if (!value) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(value);
  if (!match || (!match[1] && !match[2]) || length <= 0) return false;
  let start;
  let end;
  if (!match[1]) {
    const suffix = Number(match[2]);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return false;
    start = Math.max(0, length - suffix);
    end = length - 1;
  } else {
    start = Number(match[1]);
    end = match[2] ? Number(match[2]) : length - 1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= length || end < start) return false;
    end = Math.min(end, length - 1);
  }
  return { start, end };
}

function generate(args) {
  const { values } = parseArgs({ args, options: {
    audio: { type: "string" },
    duration: { type: "string", default: "90" },
    size: { type: "string", default: "1920x1080" },
    fps: { type: "string", default: "60" },
  } });
  const duration = Number(values.duration);
  const dimensions = /^(\d+)x(\d+)$/.exec(values.size);
  const fps = Number(values.fps);
  if (!Number.isFinite(duration) || duration <= 0 || !dimensions || !Number.isInteger(fps) || fps <= 0 || fps > 120) {
    throw new Error("Use a positive duration, size WIDTHxHEIGHT, and integer fps up to 120.");
  }
  const width = Number(dimensions[1]);
  const height = Number(dimensions[2]);
  if (width < 2 || height < 2 || width % 2 || height % 2) throw new Error("Video dimensions must be positive even numbers.");
  const audioPath = values.audio ? path.resolve(values.audio) : null;
  if (audioPath) {
    const probe = JSON.parse(command("ffprobe", ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=duration:format=duration", "-of", "json", audioPath]));
    const audioDuration = Number(probe.streams?.[0]?.duration ?? probe.format?.duration);
    if (!probe.streams?.length || !Number.isFinite(audioDuration) || audioDuration < duration) {
      throw new Error("The supplied audio file must contain an audio track at least as long as the requested duration.");
    }
  }
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "loom-dash-"));
  try {
    const mpd = path.join(temporary, "source.mpd");
    const ffmpeg = ["-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", `testsrc2=size=640x360:rate=${fps}`];
    if (audioPath) ffmpeg.push("-i", audioPath);
    ffmpeg.push("-map", "0:v:0", "-vf", `scale=${width}:${height}:flags=fast_bilinear`,
      "-c:v", "libx264", "-preset", "ultrafast", "-x264-params", "cabac=1:8x8dct=1",
      "-pix_fmt", "yuv420p", "-threads:v", "4", "-g", String(fps * 2), "-keyint_min", String(fps * 2), "-sc_threshold", "0", "-crf", "27");
    if (audioPath) ffmpeg.push("-map", "1:a:0", "-c:a", "aac", "-b:a", "128k");
    else ffmpeg.push("-an");
    ffmpeg.push("-t", String(duration), "-f", "dash", "-single_file", "1", "-global_sidx", "1", "-seg_duration", "2", "-use_template", "0", "-use_timeline", "0", mpd);
    console.log("Generating local DASH test media. This can take a few minutes.");
    command("ffmpeg", ffmpeg);
    const xml = fs.readFileSync(mpd, "utf8");
    const presentation = /mediaPresentationDuration="PT(?:(\d+)H)?(?:(\d+)M)?([\d.]+)S"/.exec(xml);
    if (!presentation) throw new Error("FFmpeg did not produce a supported presentation duration.");
    const metadata = { durationSeconds: Number(presentation[1] ?? 0) * 3600 + Number(presentation[2] ?? 0) * 60 + Number(presentation[3]) };
    fs.mkdirSync(directory, { recursive: true });
    for (const match of xml.matchAll(/<Representation\b([^>]*)>([\s\S]*?)<\/Representation>/g)) {
      const attributes = Object.fromEntries([...match[1].matchAll(/([\w]+)="([^"]*)"/g)].map((part) => [part[1], part[2]]));
      const base = /<BaseURL>([^<]+)<\/BaseURL>/.exec(match[2])?.[1];
      const kind = attributes.mimeType?.split("/")[0];
      if (!base || path.basename(base) !== base || !["video", "audio"].includes(kind)) throw new Error("Unexpected FFmpeg representation.");
      const source = path.join(temporary, base);
      const ranges = findRanges(source);
      const itag = kind === "video" ? 1 : 2;
      metadata[kind] = {
        itag, mimeType: attributes.mimeType, codecs: attributes.codecs,
        bitrate: Number(attributes.bandwidth), ...ranges,
        ...(kind === "video" ? { width: Number(attributes.width), height: Number(attributes.height) } : {}),
        url: `${origin}/${kind}.mp4?itag=${itag}`,
      };
      fs.copyFileSync(source, path.join(directory, `${kind}.mp4`));
    }
    if (!metadata.video || (audioPath && !metadata.audio)) throw new Error("Missing generated representation.");
    fs.writeFileSync(path.join(directory, "metadata.json"), JSON.stringify(metadata, null, 2));
    console.log(`Fixture ready in ${directory}${metadata.audio ? " with audio" : " (video only)"}.`);
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}

function createFixtureHandler(root = directory) {
  const metadataPath = path.join(root, "metadata.json");
  if (!fs.existsSync(metadataPath)) throw new Error("Run generate first.");
  const metadata = JSON.parse(fs.readFileSync(metadataPath, "utf8"));
  const files = { "/video.mp4": "video.mp4", ...(metadata.audio ? { "/audio.mp4": "audio.mp4" } : {}) };
  return (request, response) => {
    const pathname = new URL(request.url, origin).pathname;
    if (!["GET", "HEAD"].includes(request.method)) { response.writeHead(405).end(); return; }
    if (pathname === "/metadata.json") {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(request.method === "HEAD" ? undefined : JSON.stringify(metadata));
      return;
    }
    const name = files[pathname];
    if (!name) { response.writeHead(404).end(); return; }
    const file = path.join(root, name);
    const length = fs.statSync(file).size;
    const range = parseRange(request.headers.range, length);
    if (range === false) { response.writeHead(416, { "Content-Range": `bytes */${length}` }).end(); return; }
    const start = range?.start ?? 0;
    const end = range?.end ?? length - 1;
    const headers = { "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Content-Length": end - start + 1 };
    if (name === "audio.mp4") headers["Content-Type"] = "audio/mp4";
    if (range) headers["Content-Range"] = `bytes ${start}-${end}/${length}`;
    const status = range ? 206 : 200;
    console.log(`[fixture] ${name} ${request.headers.range ?? "full"} -> ${status}`);
    response.writeHead(status, headers);
    if (request.method === "HEAD") response.end();
    else fs.createReadStream(file, { start, end }).pipe(response);
  };
}

function serve() {
  const server = http.createServer(createFixtureHandler());
  server.on("error", (error) => { console.error(error.message); process.exitCode = 1; });
  server.listen(port, "127.0.0.1", () => console.log(`DASH fixture listening on ${origin}`));
}

if (require.main === module) {
  try {
    const [action, ...args] = process.argv.slice(2);
    if (action === "generate") generate(args);
    else if (action === "serve") serve();
    else throw new Error("Usage: node scripts/spike-dash-fixture.cjs generate [--audio FILE] [--duration 90] [--size 1920x1080] [--fps 60] | serve");
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}

module.exports = { createFixtureHandler, findRanges, parseRange };
