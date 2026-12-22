const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    // 1. Health Check
    if (path === "/" && request.method === "GET") {
      return jsonResponse({
        ok: true,
        service: "Creator Home Hub Worker",
        routes: ["/ai", "/kick/token"],
      });
    }

    // 2. Universal AI Proxy (POST /ai)
    if (path === "/ai" && request.method === "POST") {
      try {
        const body = await request.json();
        const provider = (body.provider || "gemini").toLowerCase();
        const model = body.model || (provider === "gemini" ? "gemini-2.0-flash" : provider === "openai" ? "gpt-4o-mini" : "claude-3-5-sonnet-latest");
        const apiKey = body.apiKey || env.GEMINI_API_KEY || env.AI_API_KEY || "";
        const baseUrl = body.baseUrl || "";
        const prompt = body.prompt || "";

        if (!prompt) return jsonResponse({ error: "Missing prompt" }, 400);
        if (!apiKey) return jsonResponse({ error: "Missing API key" }, 400);

        let text = "";
        if (provider === "gemini") {
          const geminiUrl = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(apiKey);
          const r = await fetch(geminiUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
          });
          const d = await r.json();
          if (!r.ok) return jsonResponse({ error: d.error?.message || "Gemini API error" }, r.status);
          text = d.candidates?.[0]?.content?.parts?.[0]?.text || "";
        } else if (provider === "openai" || provider === "custom") {
          const endpoint = provider === "custom" && baseUrl ? baseUrl : "https://api.openai.com/v1/chat/completions";
          const r = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }] }),
          });
          const d = await r.json();
          if (!r.ok) return jsonResponse({ error: d.error?.message || "OpenAI/Custom API error" }, r.status);
          text = d.choices?.[0]?.message?.content || "";
        } else if (provider === "claude") {
          const r = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-api-key": apiKey,
              "anthropic-version": "2023-06-01",
            },
            body: JSON.stringify({ model, max_tokens: 1024, messages: [{ role: "user", content: prompt }] }),
          });
          const d = await r.json();
          if (!r.ok) return jsonResponse({ error: d.error?.message || "Claude API error" }, r.status);
          text = d.content?.[0]?.text || "";
        } else {
          return jsonResponse({ error: "Unsupported provider" }, 400);
        }

        return jsonResponse({ ok: true, text });
      } catch (err) {
        return jsonResponse({ error: err.message || "Worker AI proxy error" }, 500);
      }
    }

    // 3. Kick OAuth Token Exchange (POST /kick/token)
    if (path === "/kick/token" && request.method === "POST") {
      try {
        const body = await request.json();
        const code = body.code || "";
        const redirectUri = body.redirect_uri || "";
        const codeVerifier = body.code_verifier || "";
        const clientId = env.KICK_CLIENT_ID || "01MAEN97MJ2YYY12T5WSA9TXSP";
        const clientSecret = env.KICK_CLIENT_SECRET || "";

        if (!code || !redirectUri) return jsonResponse({ error: "Missing code or redirect_uri" }, 400);
        if (!clientSecret) return jsonResponse({ error: "KICK_CLIENT_SECRET not set in Worker secrets" }, 500);

        const params = new URLSearchParams({
          grant_type: "authorization_code",
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          code,
        });
        if (codeVerifier) params.append("code_verifier", codeVerifier);

        const r = await fetch("https://id.kick.com/oauth/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: params.toString(),
        });
        const d = await r.json();
        return jsonResponse(d, r.status);
      } catch (err) {
        return jsonResponse({ error: err.message || "Kick token exchange failed" }, 500);
      }
    }

    return jsonResponse({ error: "Not found", path }, 404);
  },

  async scheduled(event, env, ctx) {
    console.log("Creator Home Hub cron tick:", new Date().toISOString());
  },
};
