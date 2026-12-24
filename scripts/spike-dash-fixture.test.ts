import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Writable } from "node:stream";
import { finished } from "node:stream/promises";
import { describe, expect, it, vi } from "vitest";

const requireFixture = createRequire(join(process.cwd(), "package.json"));
const { parseRange, findRanges, createFixtureHandler } = requireFixture("./scripts/spike-dash-fixture.cjs") as {
  parseRange: (range: string | undefined, length: number) => unknown;
  findRanges: (file: string) => unknown;
  createFixtureHandler: (root: string) => (request: object, response: object) => void;
};

class Response extends Writable {
  status = 0;
  headers: Record<string, string | number> = {};
  chunks: Buffer[] = [];
  writeHead(status: number, headers = {}) { this.status = status; this.headers = headers; return this; }
  _write(chunk: Buffer, _encoding: BufferEncoding, callback: (error?: Error | null) => void) {
    this.chunks.push(chunk);
    callback();
  }
}

describe("local DASH fixture", () => {
  it("handles bounded, open, suffix and invalid byte ranges", () => {
    expect(parseRange("bytes=2-5", 10)).toEqual({ start: 2, end: 5 });
    expect(parseRange("bytes=8-", 10)).toEqual({ start: 8, end: 9 });
    expect(parseRange("bytes=-3", 10)).toEqual({ start: 7, end: 9 });
    expect(parseRange("bytes=10-12", 10)).toBe(false);
    expect(parseRange("bytes=5-2", 10)).toBe(false);
  });

  it("serves the requested bytes and identifies the MP4 index", async () => {
    const root = mkdtempSync(join(tmpdir(), "loom-fixture-test-"));
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    try {
      writeFileSync(join(root, "metadata.json"), JSON.stringify({ video: {} }));
      writeFileSync(join(root, "video.mp4"), "abcdefghij");
      const boxes = Buffer.alloc(28);
      for (const [offset, size, type] of [[0, 8, "ftyp"], [8, 8, "moov"], [16, 12, "sidx"]] as const) {
        boxes.writeUInt32BE(size, offset);
        boxes.write(type, offset + 4, "ascii");
      }
      writeFileSync(join(root, "boxes.mp4"), boxes);
      expect(findRanges(join(root, "boxes.mp4"))).toEqual({
        initRange: { start: 0, end: 15 }, indexRange: { start: 16, end: 27 },
      });
      const handler = createFixtureHandler(root);
      const response = new Response();
      handler({ method: "GET", url: "/video.mp4?itag=1", headers: { range: "bytes=2-5" } }, response);
      await finished(response);
      expect(response.status).toBe(206);
      expect(response.headers["Content-Range"]).toBe("bytes 2-5/10");
      expect(Buffer.concat(response.chunks).toString()).toBe("cdef");

      const invalid = new Response();
      handler({ method: "GET", url: "/video.mp4", headers: { range: "bytes=10-" } }, invalid);
      await finished(invalid);
      expect(invalid.status).toBe(416);
      expect(invalid.headers["Content-Range"]).toBe("bytes */10");
    } finally {
      log.mockRestore();
      rmSync(root, { recursive: true, force: true });
    }
  });
});
