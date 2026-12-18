// Vercel preserves the public request path when rewriting to this function.
let app;

export default async function handler(req, res) {
  req.url = req.url.replace(/^\/api(?=\/|\?|$)/, "") || "/";
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/" && url.searchParams.has("path")) {
    url.pathname = "/" + url.searchParams.get("path");
    url.searchParams.delete("path");
    req.url = url.pathname + url.search;
  }
  if (url.pathname === "/health") {
    return res.status(200).json({ status: "ok" });
  }
  if (!process.env.DATABASE_URL || !process.env.JWT_SECRET) {
    return res.status(503).json({ error: { message: "The preview API is not configured." } });
  }

  if (!app) {
    process.env.API_BASE_PATH = "/api";
    // The Vercel function and photo bucket may run in different AWS regions.
    if (process.env.S3_REGION) process.env.AWS_REGION = process.env.S3_REGION;
    if (!process.env.WEB_ORIGIN && process.env.VERCEL_URL) {
      process.env.WEB_ORIGIN = `https://${process.env.VERCEL_URL}`;
    }
    const { createApp } = await import("../apps/web/api/dist/app.js");
    app = createApp();
  }
  return app(req, res);
}
