// Cloudflare Pages Function: /api/* -> Python backend (FastAPI + bot).
// The static site lives on Pages; the bot and database stay on the Python host.
// Required Pages environment variable: BOT_ORIGIN=https://<backend-domain>

export async function onRequest(context) {
  const { request, env } = context;
  const origin = String(env.BOT_ORIGIN || "").replace(/\/+$/, "");
  if (!origin) {
    return new Response("BOT_ORIGIN is not configured", {
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const incoming = new URL(request.url);
  const target = new URL(incoming.pathname + incoming.search, origin + "/");

  // Let fetch set the backend Host; otherwise the API may detect the Pages
  // domain as its own public URL.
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
