import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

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
    plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
