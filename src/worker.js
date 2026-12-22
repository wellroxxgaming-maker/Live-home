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
export async function handleLiveChatTick(request, env) {
  const { accessToken, liveChatId, pageToken = "", commands = {}, spamConfig = {} } = await request.json();
  if (!accessToken || !liveChatId) {
    return Response.json({ ok: false, error: "missing_oauth_or_chat_id" }, { status: 400 });
  }

  const qs = new URLSearchParams({
    liveChatId,
    part: "snippet,authorDetails",
    maxResults: "50"
  });
  if (pageToken) qs.set("pageToken", pageToken);

  const listRes = await fetch(
    `https://www.googleapis.com/youtube/v3/liveChat/messages?${qs.toString()}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const data = await listRes.json();
  if (!listRes.ok) {
    return Response.json({ ok: false, error: "yt_poll_failed", details: data }, { status: 502 });
  }

  const replies = [];
  for (const item of data.items || []) {
    const text = (item.snippet?.displayMessage || "").trim();
    const author = item.authorDetails?.displayName || "Viewer";
    const cmdKey = text.split(/\s+/)[0]?.toLowerCase();

    if (spamConfig.blockLinks && /(https?:\/\/|www\.)/i.test(text)) {
      replies.push({ author, action: "DELETE_OR_TIMEOUT", reason: "link_blocked" });
      continue;
    }

    if (cmdKey && commands[cmdKey]) {
      const replyText = `@${author} ${commands[cmdKey]}`;
      await fetch("https://www.googleapis.com/youtube/v3/liveChat/messages?part=snippet", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          snippet: {
            liveChatId,
            type: "textMessageEvent",
            textMessageDetails: { messageText: replyText }
          }
        })
      });
      replies.push({ author, action: "REPLIED", text: replyText });
    }
  }

  return Response.json({
    ok: true,
    pollIntervalMs: data.pollingIntervalMillis || 5000,
    nextPageToken: data.nextPageToken || null,
    replies
  });
}

export default {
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

    if (url.pathname === "/livechat/tick" && request.method === "POST") {
      const res = await handleLiveChatTick(request, env);
      const headers = new Headers(res.headers);
      Object.entries(cors).forEach(([k, v]) => headers.set(k, v));
      return new Response(res.body, { status: res.status, headers });
    }

    return Response.json({ ok: true, service: "creatorhomehub-worker" }, { headers: cors });
  }
};
