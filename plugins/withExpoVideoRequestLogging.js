const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('@expo/config-plugins');

const marker = '// LOOM_MEDIA_REQUEST_DIAGNOSTICS';

module.exports = function withExpoVideoRequestLogging(config) {
  return withDangerousMod(config, ['android', async (config) => {
    const sourcePath = path.join(
      config.modRequest.projectRoot,
      'node_modules/expo-video/android/src/main/java/expo/modules/video/utils/DataSourceUtils.kt',
    );
    let source = fs.readFileSync(sourcePath, 'utf8');
    if (!source.includes('import okhttp3.Interceptor')) {
      source = source.replace(
        'import okhttp3.OkHttpClient',
        'import okhttp3.OkHttpClient\nimport okhttp3.Interceptor\nimport android.util.Log',
      );
    }
    source = source.replace(
      '    DefaultDataSource.Factory(context)',
      '    DefaultDataSource.Factory(context, buildOkHttpDataSourceFactory(context, videoSource))',
    );
    source = source.replace(
      'val client = OkHttpClient.Builder().build()',
      `${marker}
  val client = OkHttpClient.Builder()
    .addInterceptor(Interceptor { chain ->
      val request = chain.request()
      val startedAt = System.nanoTime()
      try {
        val response = chain.proceed(request)
        Log.i("LoomMediaRequest", "host=\${request.url.host} range=\${request.header("Range") ?: "none"} status=\${response.code} contentRange=\${response.header("Content-Range") ?: "none"} elapsedMs=\${(System.nanoTime() - startedAt) / 1_000_000}")
        response
      } catch (error: Exception) {
        Log.e("LoomMediaRequest", "host=\${request.url.host} range=\${request.header("Range") ?: "none"} failed=\${error.javaClass.simpleName} elapsedMs=\${(System.nanoTime() - startedAt) / 1_000_000}")
        throw error
      }
    }).build()`,
    );
    if (!source.includes('Log.i("LoomMediaRequest", "PLUGIN_ACTIVE source=expo-video")')) {
      source = source.replace(
        'fun buildExpoVideoMediaSource(context: Context, videoSource: VideoSource): MediaSource {',
        'fun buildExpoVideoMediaSource(context: Context, videoSource: VideoSource): MediaSource {\n  Log.i("LoomMediaRequest", "PLUGIN_ACTIVE source=expo-video")',
      );
    }
    // Also upgrade files patched by an earlier prebuild.
    if (!source.includes('itag=${request.url.queryParameter("itag")')) {
      source = source.replaceAll(
        'host=${request.url.host}',
        'itag=${request.url.queryParameter("itag")?.toIntOrNull() ?: "unknown"} host=${request.url.host}',
      );
    }
    if (!source.includes(marker) || !source.includes('DefaultDataSource.Factory(context, buildOkHttpDataSourceFactory(context, videoSource))')) {
      throw new Error('Could not patch Expo Video request logging');
    }
    fs.writeFileSync(sourcePath, source);
    return config;
  }]);
};
