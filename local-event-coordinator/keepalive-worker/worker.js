/**
 * Lightweight Cloudflare Worker Cron Trigger to keep Supabase free-tier
 * PostgreSQL awake (prevents 7-day idle pausing).
 * Schedule: every 3 days at 12:00 UTC (0 12 *\/3 * *)
 */
export default {
  async scheduled(_event, env, ctx) {
    const targetUrl =
      env.KEEPALIVE_URL ||
      "https://events.warringdigitalsolutions.com/api/keepalive";

    ctx.waitUntil(
      fetch(targetUrl, {
        method: "GET",
        headers: { "User-Agent": "WarringDigital-Supabase-KeepAlive/1.0" },
      })
    );
  },
};
