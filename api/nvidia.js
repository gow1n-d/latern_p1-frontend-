export const config = { runtime: "edge" };

const ALLOWED_PATHS = new Set(["v1/chat/completions", "v1/models"]);

export default async function handler(req) {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }

  const reqUrl = new URL(req.url);
  const path = (reqUrl.searchParams.get("path") || "").replace(/^\/+/, "");
  if (!ALLOWED_PATHS.has(path)) {
    return new Response(JSON.stringify({ error: "Endpoint not allowed" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const apiKey = process.env.NVIDIA_API_KEY || process.env.VITE_NVIDIA_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error: {
          message:
            "NVIDIA API key is missing on the server. Set NVIDIA_API_KEY in Vercel Environment Variables and redeploy.",
        },
      }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    Accept: req.headers.get("accept") || "application/json",
  };
  const contentType = req.headers.get("content-type");
  if (contentType) headers["Content-Type"] = contentType;

  let upstream;
  try {
    upstream = await fetch(`https://integrate.api.nvidia.com/${path}`, {
      method: req.method,
      headers,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : req.body,
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: { message: err instanceof Error ? err.message : "Upstream NVIDIA request failed" },
      }),
      { status: 502, headers: { "Content-Type": "application/json" } }
    );
  }

  const respHeaders = new Headers();
  const upCt = upstream.headers.get("content-type");
  if (upCt) respHeaders.set("Content-Type", upCt);
  respHeaders.set("Cache-Control", "no-store");

  return new Response(upstream.body, {
    status: upstream.status,
    headers: respHeaders,
  });
}
