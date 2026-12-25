import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import paperforgeHandler from "./api/paperforge.js";

function paperforgeDevApi(env: Record<string, string>): Plugin {
  return {
    name: "paperforge-dev-api",
    configureServer(server) {
      // Populate server-side env vars so api/paperforge.js matches Vercel runtime
      for (const key of ["NVIDIA_API_KEY", "VITE_NVIDIA_API_KEY", "ZEROGPT_API_KEY", "VITE_ZEROGPT_API_KEY", "NVIDIA_MODEL", "VITE_NVIDIA_MODEL"]) {
        if (env[key] && !process.env[key]) {
          process.env[key] = env[key];
        }
      }
      server.middlewares.use("/api/paperforge", async (req, res) => {
        try {
          const url = `http://${req.headers.host || "localhost:8080"}/api/paperforge${req.url || ""}`;
          const chunks: Buffer[] = [];
          if (req.method !== "GET" && req.method !== "HEAD" && req.method !== "OPTIONS") {
            for await (const chunk of req) chunks.push(Buffer.from(chunk));
          }
          const webHeaders = new Headers();
          const hopByHop = new Set(["connection", "keep-alive", "transfer-encoding", "content-length", "upgrade", "proxy-connection"]);
          for (const [key, value] of Object.entries(req.headers)) {
            if (!value || hopByHop.has(key.toLowerCase())) continue;
            webHeaders.set(key, Array.isArray(value) ? value.join(", ") : value);
          }
          const webReq = new Request(url, {
            method: req.method || "GET",
            headers: webHeaders,
            body: chunks.length > 0 ? Buffer.concat(chunks) : undefined,
          });
          const webRes = await paperforgeHandler(webReq);
          res.statusCode = webRes.status;
          webRes.headers.forEach((value: string, key: string) => res.setHeader(key, value));
          if (!webRes.body) {
            res.end();
            return;
          }
          const reader = webRes.body.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            res.write(Buffer.from(value));
          }
          res.end();
        } catch (err) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: { message: err instanceof Error ? err.message : "Dev API error" } }));
        }
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load server-side env vars (including non-VITE_ secrets) for local dev proxy only
  const env = loadEnv(mode, process.cwd(), "");
  const nvidiaKey = (env.NVIDIA_API_KEY || env.VITE_NVIDIA_API_KEY || "").trim();
  const zerogptKey = (env.ZEROGPT_API_KEY || env.VITE_ZEROGPT_API_KEY || "").trim();

  return {
    server: {
      host: "::",
      port: 8080,
      watch: {
        usePolling: true,
      },
      hmr: {
        clientPort: 8080,
        overlay: true,
      },
      proxy: {
        "/api/nvidia": {
          target: "https://integrate.api.nvidia.com",
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/api\/nvidia/, ""),
          secure: true,
          configure: (proxy) => {
            proxy.on("proxyReq", (proxyReq) => {
              if (nvidiaKey) {
                proxyReq.setHeader("Authorization", `Bearer ${nvidiaKey}`);
              }
            });
          },
        },
        "/api/zerogpt": {
          target: "https://api.zerogpt.com",
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/api\/zerogpt/, ""),
          secure: true,
          configure: (proxy) => {
            proxy.on("proxyReq", (proxyReq) => {
              if (zerogptKey) {
                proxyReq.setHeader("ApiKey", zerogptKey);
              }
            });
          },
        },
      },
    },
    plugins: [react(), paperforgeDevApi(env), mode === "development" && componentTagger()].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
