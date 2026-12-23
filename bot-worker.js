const CLIENT_ID = '690084984765-5kq4nia32juo398j04amkgic4gvc7hev.apps.googleusercontent.com';
const BOT = '@creatorhomehubbot';
const COMMANDS = { '!hello': 'Hello! Welcome to the stream.', '!bot': 'I am Creator Home Hub Bot.' };
const BANNED = ['free subscribers', 'sub4sub'];

const token = async (env, extra) => (await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, ...extra })
})).json();

async function yt(access, path, method = 'GET', body) {
  const r = await fetch('https://www.googleapis.com/youtube/v3/' + path, {
    method,
    headers: { Authorization: 'Bearer ' + access, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body)
  });
  const d = r.status === 204 ? {} : await r.json();
  if (!r.ok) throw new Error(d.error?.message || r.status);
  return d;
}

const access = async env => (await token(env, {
  grant_type: 'refresh_token', refresh_token: await env.BOT_KV.get('refresh')
})).access_token;

export default {
  async fetch(req, env) {
    const u = new URL(req.url), redirect_uri = u.origin + '/callback';
    if (u.pathname === '/login') {
      const state = crypto.randomUUID();
      await env.BOT_KV.put('state:' + state, '1', { expirationTtl: 600 });
      return Response.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
        client_id: CLIENT_ID, redirect_uri, state, response_type: 'code', access_type: 'offline', prompt: 'consent',
        scope: 'https://www.googleapis.com/auth/youtube.force-ssl'
      }), 302);
    }
    if (u.pathname === '/callback') {
      if (!await env.BOT_KV.get('state:' + u.searchParams.get('state'))) return new Response('Try /login again');
      const t = await token(env, { grant_type: 'authorization_code', code: u.searchParams.get('code'), redirect_uri });
      const me = (await yt(t.access_token, 'channels?part=snippet&mine=true')).items?.[0];
      if (me?.snippet.customUrl?.toLowerCase() !== BOT) return new Response('Please sign in with ' + BOT);
      await env.BOT_KV.put('refresh', t.refresh_token);
      return new Response('Bot connected');
    }
    if (u.pathname === '/join' && env.ADMIN_KEY && u.searchParams.get('key') === env.ADMIN_KEY) {
      const v = (await yt(await access(env), 'videos?part=liveStreamingDetails&id=' + encodeURIComponent(u.searchParams.get('video')))).items?.[0];
      const chat = v?.liveStreamingDetails?.activeLiveChatId;
      if (!chat) return new Response('No active live chat');
      await env.BOT_KV.put('chat:' + chat, JSON.stringify({ page: '', strikes: {} }), { expirationTtl: 43200 });
      return new Response('Bot joined');
    }
    return new Response('CHH bot');
  },

  async scheduled(event, env) {
    const { keys } = await env.BOT_KV.list({ prefix: 'chat:' });
    if (!keys.length) return;
    const a = await access(env);
    for (const { name, expiration } of keys) {
      const liveChatId = name.slice(5);
      try {
        const s = JSON.parse(await env.BOT_KV.get(name));
        const d = await yt(a, `liveChat/messages?part=snippet,authorDetails&liveChatId=${liveChatId}&pageToken=${s.page}`);
        for (const m of s.page ? d.items : []) {
          const text = (m.snippet.displayMessage || '').trim(), who = m.authorDetails;
          if (who.isChatOwner || who.isChatModerator) continue;
          if (/https?:\/\//i.test(text) || BANNED.some(w => text.toLowerCase().includes(w))) {
            await yt(a, 'liveChat/messages?id=' + m.id, 'DELETE');
            s.strikes[who.channelId] = (s.strikes[who.channelId] || 0) + 1;
            if (s.strikes[who.channelId] >= 3) {
              await yt(a, 'liveChat/bans?part=snippet', 'POST', { snippet: { liveChatId, type: 'temporary', banDurationSeconds: 300, bannedUserDetails: { channelId: who.channelId } } });
              s.strikes[who.channelId] = 0;
            }
          } else if (COMMANDS[text.toLowerCase()]) {
            await yt(a, 'liveChat/messages?part=snippet', 'POST', { snippet: { liveChatId, type: 'textMessageEvent', textMessageDetails: { messageText: COMMANDS[text.toLowerCase()] } } });
          }
        }
        s.page = d.nextPageToken;
        await env.BOT_KV.put(name, JSON.stringify(s), { expiration });
      } catch (e) {
        console.log(liveChatId, e.message);
      }
    }
  }
};
