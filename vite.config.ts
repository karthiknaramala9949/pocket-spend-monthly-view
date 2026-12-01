// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import type { Plugin } from "vite";

function injectSwPrecacheManifest(): Plugin {
  return {
    name: "expenses-tracker-sw-precache",
    apply: "build",
    enforce: "post",
    buildApp: {
      order: "post",
      async handler() {
        const { readdir, readFile, writeFile } = await import("node:fs/promises");
        const { join } = await import("node:path");
        const publicDir = join(process.cwd(), ".output", "public");
        const assetsDir = join(publicDir, "assets");
        const swPath = join(publicDir, "sw.js");
        try {
          const [files, swSource] = await Promise.all([
            readdir(assetsDir),
            readFile(swPath, "utf8"),
          ]);
          const assetUrls = files
            .filter((name) => !name.endsWith(".map"))
            .map((name) => `/assets/${name}`);
          const nextSw = swSource.replace(
            "const BUILT_ASSETS = [];",
            `const BUILT_ASSETS = ${JSON.stringify(assetUrls)};`,
          );
          await writeFile(swPath, nextSw, "utf8");
        } catch {
          // Ignore if public output is not emitted in this build phase
        }
      },
    },
  };
}

export default defineConfig({
  plugins: [injectSwPrecacheManifest()],
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
    // Pre-render the standalone app shell to static HTML so .output/public can be served
    // directly from any static host or CDN without requiring a running backend server.
    prerender: {
      enabled: true,
      crawlLinks: false,
    },
  },
});
