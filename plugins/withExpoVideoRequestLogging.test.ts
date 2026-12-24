import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

const requirePlugin = createRequire(join(process.cwd(), "package.json"));
const plugin = requirePlugin("./plugins/withExpoVideoRequestLogging.js") as (config: object) => {
  mods: { android: { dangerous: (config: object) => Promise<unknown> } };
};

describe("Expo Video request logging", () => {
  it("builds expo-video from source so the logging patch is compiled", () => {
    const packageConfig = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8"));
    expect(packageConfig.expo.autolinking.android.buildFromSource).toContain("expo-video");
  });

  it("adds track labels and remains idempotent across prebuilds", async () => {
    const root = mkdtempSync(join(tmpdir(), "loom-logging-test-"));
    try {
      const file = join(root, "node_modules/expo-video/android/src/main/java/expo/modules/video/utils/DataSourceUtils.kt");
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, `import okhttp3.OkHttpClient
fun buildBaseDataSourceFactory(context: Context, videoSource: VideoSource) {
    DefaultDataSource.Factory(context)
}
fun buildOkHttpDataSourceFactory() {
  val client = OkHttpClient.Builder().build()
}
fun buildExpoVideoMediaSource(context: Context, videoSource: VideoSource): MediaSource {
}
`);
      const config = plugin({ name: "Test", slug: "test" });
      const run = () => config.mods.android.dangerous({
        ...config,
        modRequest: { projectRoot: root, platform: "android", modName: "dangerous" },
      });
      await run();
      const first = readFileSync(file, "utf8");
      expect(first.match(/queryParameter\("itag"\)/g)).toHaveLength(2);
      expect(first).toContain("PLUGIN_ACTIVE source=expo-video");
      await run();
      expect(readFileSync(file, "utf8")).toBe(first);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
