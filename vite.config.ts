// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { execFile } from "node:child_process";
import { readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import type { Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";

function devProjectZipPlugin(): Plugin {
  async function serveZip(
    res: import("node:http").ServerResponse,
    targetDir: string,
    archiveRootName: string,
    downloadFilename: string,
  ) {
    const outZip = join(tmpdir(), `${archiveRootName}-${Date.now()}.zip`);
    const pyScript = `
import os, sys, zipfile
root, out_path, top_dir = sys.argv[1], sys.argv[2], sys.argv[3]
exclude_dirs = {"node_modules", ".git", "dist", "dev-dist", ".output", ".vite", ".wrangler", ".tanstack", ".expo", "android", "ios"}
exclude_exts = (".zip", ".pem", ".key", ".sqlite", ".db", ".log")
with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED) as zf:
    for cur_root, dirs, files in os.walk(root):
        dirs[:] = sorted(d for d in dirs if d not in exclude_dirs)
        for fname in sorted(files):
            if fname.startswith(".env") and fname != ".env.example":
                continue
            if fname.endswith(exclude_exts):
                continue
            full = os.path.join(cur_root, fname)
            rel = os.path.relpath(full, root)
            zf.write(full, os.path.join(top_dir, rel))
`;
    try {
      await new Promise<void>((resolve, reject) => {
        execFile("python3", ["-c", pyScript, targetDir, outZip, archiveRootName], (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      const data = await readFile(outZip);
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", `attachment; filename="${downloadFilename}"`);
      res.setHeader("Content-Length", String(data.length));
      res.end(data);
    } catch {
      res.statusCode = 500;
      res.end("Failed to create archive");
    } finally {
      await rm(outZip, { force: true }).catch(() => undefined);
    }
  }

  return {
    name: "dev-project-zip-export",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/vuna-halisi-projet.zip", async (req, res, next) => {
        if (req.method !== "GET") return next();
        const rootDir = server.config.root || process.cwd();
        await serveZip(res, rootDir, "vuna-halisi", "vuna-halisi-projet.zip");
      });
      server.middlewares.use("/vuna-halisi-expo.zip", async (req, res, next) => {
        if (req.method !== "GET") return next();
        const rootDir = server.config.root || process.cwd();
        await serveZip(res, join(rootDir, "mobile-expo"), "vuna-halisi-mobile", "vuna-halisi-expo.zip");
      });
    },
  };
}

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    plugins: [
      devProjectZipPlugin(),
      VitePWA({
        outDir: ".output/public",
        registerType: "autoUpdate",
        injectRegister: false,
        includeAssets: ["favicon.ico", "icon.svg", "apple-touch-icon.png"],
        manifest: {
          id: "/",
          name: "VUNA Halisi — Identité & Microcrédit",
          short_name: "VUNA Halisi",
          description:
            "Application mobile conversationnelle : identité numérique Halisi, suivi agricole et microcrédit responsable.",
          theme_color: "#104b35",
          background_color: "#104b35",
          display: "standalone",
          orientation: "portrait-primary",
          scope: "/",
          start_url: "/",
          lang: "fr",
          categories: ["finance", "productivity"],
          icons: [
            {
              src: "/pwa-192x192.png",
              sizes: "192x192",
              type: "image/png",
              purpose: "any",
            },
            {
              src: "/pwa-512x512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "any",
            },
            {
              src: "/pwa-maskable-512x512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable",
            },
          ],
          shortcuts: [
            {
              name: "Identité Halisi",
              short_name: "Identité",
              url: "/auth",
              icons: [{ src: "/pwa-192x192.png", sizes: "192x192", type: "image/png" }],
            },
            {
              name: "Mon exploitation",
              short_name: "Exploitation",
              url: "/exploitation",
              icons: [{ src: "/pwa-192x192.png", sizes: "192x192", type: "image/png" }],
            },
            {
              name: "Assistant agricole",
              short_name: "Assistant",
              url: "/conseils",
              icons: [{ src: "/pwa-192x192.png", sizes: "192x192", type: "image/png" }],
            },
            {
              name: "Demande de microcrédit",
              short_name: "Microcrédit",
              url: "/financement",
              icons: [{ src: "/pwa-192x192.png", sizes: "192x192", type: "image/png" }],
            },
          ],
        },
        workbox: {
          navigateFallback: null,
          globDirectory: ".output/public",
          globPatterns: [
            "assets/**/*.{js,css,woff2,jpg,png,svg,webp}",
            "*.{ico,png,svg,webmanifest}",
          ],
          runtimeCaching: [
            {
              urlPattern: ({ url }) =>
                url.pathname.startsWith("/_serverFn") ||
                url.pathname.startsWith("/api/") ||
                url.hostname.endsWith(".supabase.co"),
              handler: "NetworkOnly",
            },
            {
              urlPattern: ({ request }) => request.mode === "navigate",
              handler: "NetworkFirst",
              options: {
                cacheName: "vuna-pages-cache",
                networkTimeoutSeconds: 4,
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
              handler: "StaleWhileRevalidate",
              options: {
                cacheName: "google-fonts-cache",
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
    ],
    resolve: {
      dedupe: ["@tanstack/react-router"],
    },
    optimizeDeps: {
      include: [
        "@tanstack/react-router",
        "@radix-ui/react-checkbox",
        "@radix-ui/react-dialog",
        "@radix-ui/react-select",
        "@radix-ui/react-slot",
        "lucide-react",
      ],
    },
    server: {
      host: "0.0.0.0",
      port: 3000,
      allowedHosts: true,
      hmr: false,
    },
  },
});
