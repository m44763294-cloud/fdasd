// Gumroad: static site on Cloudflare Workers, Python bot + FastAPI elsewhere.
// Matching static assets are served by the ASSETS binding; /api/* and /health
// are proxied to BOT_ORIGIN. This Worker must have a script: a static-only
// Worker cannot hold BOT_ORIGIN or proxy API requests.

async function proxyToBot(request, env, url) {
  const origin = String(env.BOT_ORIGIN || "").replace(/\/+$/, "");
  if (!origin) {
    return new Response("BOT_ORIGIN is not configured", {
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const target = new URL(url.pathname + url.search, origin + "/");

  // Let the runtime set the backend Host; otherwise FastAPI may detect the
  // Workers domain as its own public URL.
  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("x-forwarded-host");

  const init = {
    method: request.method,
    headers,
    redirect: "manual",
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = await request.arrayBuffer();
  }

  return fetch(target.toString(), init);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/") || url.pathname === "/health") {
      return proxyToBot(request, env, url);
    }
    if (!env.ASSETS) {
      return new Response("ASSETS binding is not configured", {
        status: 500,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }
    return env.ASSETS.fetch(request);
  },
};
