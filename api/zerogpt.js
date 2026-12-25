export const config = { runtime: "edge" };

const ALLOWED_PATHS = new Set(["api/detect/detectText"]);

export default async function handler(req) {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }

  const reqUrl = new URL(req.url);
  const path = (reqUrl.searchParams.get("path") || "").replace(/^\/+/, "");
  if (!ALLOWED_PATHS.has(path)) {
    return new Response(JSON.stringify({ success: false, message: "Endpoint not allowed" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const apiKey = (process.env.ZEROGPT_API_KEY || process.env.VITE_ZEROGPT_API_KEY || "").trim();
  if (!apiKey) {
    return new Response(
      JSON.stringify({
        success: false,
        code: 503,
        message: "ZEROGPT_API_KEY is not configured on the server.",
        data: null,
      }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }

  const isBodyMethod = req.method !== "GET" && req.method !== "HEAD";
  const body = isBodyMethod ? await req.text() : undefined;

  let upstream;
  try {
    upstream = await fetch(`https://api.zerogpt.com/${path}`, {
      method: req.method,
      headers: {
        "Content-Type": req.headers.get("content-type") || "application/json",
        ApiKey: apiKey,
      },
      body,
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        success: false,
        code: 502,
        message: err instanceof Error ? err.message : "Upstream ZeroGPT request failed",
        data: null,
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
