export const config = { runtime: "edge" };

const ALLOWED_PATHS = new Set(["v1/chat/completions", "v1/models"]);

export default async function handler(req) {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }

  const reqUrl = new URL(req.url);
  const path = (reqUrl.searchParams.get("path") || "").replace(/^\/+/, "");
  if (!ALLOWED_PATHS.has(path)) {
    return new Response(JSON.stringify({ error: { message: "Endpoint not allowed" } }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const apiKey = (process.env.NVIDIA_API_KEY || process.env.VITE_NVIDIA_API_KEY || "").trim();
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

  const isBodyMethod = req.method !== "GET" && req.method !== "HEAD";
  const body = isBodyMethod ? await req.text() : undefined;

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    Accept: req.headers.get("accept") || "application/json",
  };
  if (isBodyMethod) {
    headers["Content-Type"] = req.headers.get("content-type") || "application/json";
  }

  let upstream;
  try {
    upstream = await fetch(`https://integrate.api.nvidia.com/${path}`, {
      method: req.method,
      headers,
      body,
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
