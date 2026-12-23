export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });

    const url = new URL(request.url);
    const json = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { ...cors, "Content-Type": "application/json" }
      });

    if (url.pathname === "/health") {
      return json({
        ok: true,
        service: "creator-home-hub",
        geminiConfigured: Boolean(env.GEMINI_API_KEY),
        comingSoon: ["instagram", "chatgpt", "claude", "ollama"]
      });
    }

    if (url.pathname === "/ai" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      const provider = String(body.provider || "gemini").toLowerCase();
      const prompt = String(body.prompt || "").trim();
      if (!prompt) return json({ ok: false, error: "prompt_required" }, 400);

      if (provider !== "gemini") {
        return json({
          ok: false,
          comingSoon: true,
          provider,
          message: `${provider} is queued for a future update. Use Gemini API now.`
        }, 501);
      }

      if (!env.GEMINI_API_KEY) {
        return json({ ok: false, error: "missing_GEMINI_API_KEY_secret" }, 500);
      }

      const model = body.model || "gemini-2.5-flash";
      const apiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }]
          })
        }
      );
      const data = await apiRes.json().catch(() => ({}));
      if (!apiRes.ok) {
        return json({ ok: false, error: data.error?.message || "gemini_error" }, apiRes.status);
      }
      const reply =
        data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
      return json({ ok: true, provider: "gemini", reply });
    }

    if (url.pathname === "/yt/channel" && request.method === "GET") {
      const auth = request.headers.get("Authorization") || "";
      if (!auth.startsWith("Bearer ")) return json({ ok: false, error: "bearer_required" }, 401);
      const r = await fetch(
        "https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true",
        { headers: { Authorization: auth } }
      );
      const d = await r.json().catch(() => ({}));
      return json(d, r.status);
    }

    return json({ ok: false, error: "not_found" }, 404);
  }
};
