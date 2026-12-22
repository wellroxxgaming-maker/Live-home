export default {
  async scheduled(event, env, ctx) {
    // 03:30 UTC = 09:00 AM IST (screen-off background trigger)
    const tick = {
      ok: true,
      cron: event.cron,
      istTime: "09:00",
      ranAt: new Date().toISOString()
    };
    ctx.waitUntil(Promise.resolve(tick));
  },

  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (url.pathname === "/cron/status") {
      return Response.json(
        { ok: true, worker: "creatorhomehub", scheduleIst: "09:00", gitSynced: true },
        { headers: cors }
      );
    }

    if (url.pathname === "/kick/moderate" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      const message = String(body.message || "");
      const user = String(body.user || "viewer");
      const blocked = /(https?:\/\/|www\.|scam|hack|free\s*nitro)/i.test(message);

      return Response.json(
        {
          ok: true,
          platform: "kick",
          user,
          action: blocked ? "BLOCK" : "ALLOW",
          reason: blocked ? "link_or_flagged_text" : "clean"
        },
        { headers: cors }
      );
    }

    if (url.pathname === "/ai" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      const prompt = String(body.prompt || "");
      const provider = String(body.provider || "gemini");
      const model = String(body.model || "gemini-2.0-flash");

      return Response.json(
        {
          ok: true,
          provider,
          model,
          text: `Worker AI proxy ready (${model}) for: ${prompt.slice(0, 180)}`
        },
        { headers: cors }
      );
    }

    return Response.json(
      { ok: true, service: "creatorhomehub-worker", routes: ["/ai", "/kick/moderate", "/cron/status"] },
      { headers: cors }
    );
  }
};
