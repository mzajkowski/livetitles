// Livetitles — Cloudflare Worker + one Durable Object "room".
//
// Public:     /          phone viewer (QR target)
//             /qr        QR code page for the projector
//             /overlay   caption layer (overlay app, black bar)
//             /ws        read-only caption stream (WebSocket)
// Presenter:  /presenter page, protected by PRESENTER_PIN
//             /api/token short-lived Azure Speech token (the Azure key never leaves the Worker)
//             /publish   caption + settings stream from the presenter (WebSocket)
import { DurableObject } from 'cloudflare:workers';

const HISTORY = 500;                 // sentences kept for late joiners / phones that slept
const STALE_MS = 6 * 3600 * 1000;    // captions older than this are cleared when a new session starts
const PIN_MAX_FAILS = 10;            // wrong PINs per IP ...
const PIN_WINDOW_MS = 10 * 60 * 1000; // ... per 10 minutes, then blocked until the window ends

// Settings editable on the presenter page (stored in the room). Env vars only provide first-run defaults.
const SETTINGS_LIMITS = { title: 120, shortUrl: 200, downloadWin: 500, downloadMac: 500, source: 20, target: 20 };

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

const room = env => env.ROOM.get(env.ROOM.idFromName('main'));

const PAGES = { '/': '/viewer.html', '/presenter': '/presenter.html', '/overlay': '/overlay.html', '/qr': '/qr.html' };

// PIN check goes through the room so failed attempts can be counted per IP.
async function pinProblem(env, req, pin) {
  const r = await room(env).fetch('https://room/auth', {
    method: 'POST',
    headers: { 'X-Pin': pin || '', 'X-Ip': req.headers.get('CF-Connecting-IP') || 'local' },
  });
  return r.ok ? null : { error: await r.text(), status: r.status };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    // WebSockets → the room
    if (url.pathname === '/ws' || url.pathname === '/publish') {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
      const role = url.pathname === '/publish' ? 'pub' : 'view';
      if (role === 'pub') {
        const problem = await pinProblem(env, req, url.searchParams.get('pin'));
        if (problem) return new Response(problem.error, { status: problem.status });
      }
      const target = new URL('https://room/connect');
      target.searchParams.set('role', role);
      return room(env).fetch(new Request(target, req));
    }

    if (url.pathname === '/api/info') {
      const s = await (await room(env).fetch('https://room/settings')).json();
      return json({
        title: s.title || env.SESSION_TITLE || '',
        source: s.source || env.SOURCE_LANG || 'en-US',
        target: s.target || env.TARGET_LANG || 'en',
        engine: (env.ENGINE || 'azure').toLowerCase(),
        shortUrl: s.shortUrl || '',
        downloads: { win: s.downloadWin || '', mac: s.downloadMac || '' },
        phrases: s.phrases || [],
        corrections: s.corrections || [],
      });
    }

    if (url.pathname === '/api/check' && req.method === 'POST') {
      const problem = await pinProblem(env, req, req.headers.get('X-Pin'));
      return problem ? json({ error: problem.error }, problem.status) : json({ ok: true });
    }

    if (url.pathname === '/api/token' && req.method === 'POST') {
      const problem = await pinProblem(env, req, req.headers.get('X-Pin'));
      if (problem) return json({ error: problem.error }, problem.status);
      if (!env.AZURE_SPEECH_KEY || !env.AZURE_SPEECH_REGION)
        return json({ error: 'AZURE_SPEECH_KEY / AZURE_SPEECH_REGION are not set on the Worker' }, 500);
      let r;
      try {
        r = await fetch(`https://${env.AZURE_SPEECH_REGION}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, {
          method: 'POST', headers: { 'Ocp-Apim-Subscription-Key': env.AZURE_SPEECH_KEY },
        });
      } catch (e) { return json({ error: 'Could not reach Azure: ' + e.message }, 502); }
      if (!r.ok) return json({ error: `Azure refused the key (${r.status}). Check AZURE_SPEECH_KEY / AZURE_SPEECH_REGION.` }, 502);
      return json({ token: await r.text(), region: env.AZURE_SPEECH_REGION });
    }

    // pages & static files
    const asset = PAGES[url.pathname];
    if (asset) return env.ASSETS.fetch(new Request(new URL(asset, url), req));
    return env.ASSETS.fetch(req);
  },
};

// One room holds the caption state + settings and fans messages out to every viewer.
// Uses the WebSocket Hibernation API, so it costs nothing while idle.
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.partial = '';
    this.pinFails = new Map(); // ip -> { n, since }
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => {
      this.finals = (await ctx.storage.get('finals')) || [];
      this.lastAt = (await ctx.storage.get('lastAt')) || 0;
      this.settings = (await ctx.storage.get('settings')) || {};
      const legacyTitle = await ctx.storage.get('title'); // v1 stored only the title
      if (legacyTitle && !this.settings.title) this.settings.title = legacyTitle;
    });
  }

  async fetch(req) {
    const { pathname, searchParams } = new URL(req.url);
    if (pathname === '/settings') return Response.json(this.settings);
    if (pathname === '/auth') return this.auth(req);

    const role = searchParams.get('role') === 'pub' ? 'pub' : 'view';
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server, [role]);
    if (role === 'view') {
      if (this.lastAt && Date.now() - this.lastAt > STALE_MS) await this.reset();
      server.send(JSON.stringify({ type: 'snapshot', finals: this.finals, partial: this.partial, ...this.publicSettings() }));
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  auth(req) {
    const real = this.env.PRESENTER_PIN || '';
    if (real.length < 8) return new Response('PRESENTER_PIN is not set on the Worker (min. 8 characters)', { status: 500 });
    const ip = req.headers.get('X-Ip');
    const now = Date.now();
    const f = this.pinFails.get(ip);
    if (f && now - f.since > PIN_WINDOW_MS) this.pinFails.delete(ip);
    if ((this.pinFails.get(ip)?.n || 0) >= PIN_MAX_FAILS) return new Response('Too many wrong PINs — try again in 10 minutes', { status: 429 });

    const pin = req.headers.get('X-Pin') || '';
    let diff = pin.length ^ real.length;
    for (let i = 0; i < real.length; i++) diff |= real.charCodeAt(i) ^ (pin.charCodeAt(i) || 0);
    if (diff) {
      const cur = this.pinFails.get(ip) || { n: 0, since: now };
      cur.n++; this.pinFails.set(ip, cur);
      return new Response('Wrong PIN', { status: 401 });
    }
    return new Response('ok');
  }

  publicSettings() {
    const s = this.settings;
    return { title: s.title || '', target: s.target || '', shortUrl: s.shortUrl || '' };
  }

  async webSocketMessage(ws, raw) {
    if (!this.ctx.getTags(ws).includes('pub') || typeof raw !== 'string') return;
    let msg; try { msg = JSON.parse(raw); } catch { return; }

    if (msg.type === 'settings') return this.saveSettings(msg.settings || {});

    const text = String(msg.text ?? '').slice(0, 2000);
    if (msg.type === 'partial') this.partial = text;
    else if (msg.type === 'final') {
      this.partial = '';
      if (!text) return;
      if (this.lastAt && Date.now() - this.lastAt > STALE_MS) await this.reset();
      this.finals.push(text);
      if (this.finals.length > HISTORY) this.finals.splice(0, this.finals.length - HISTORY);
      this.lastAt = Date.now();
      await this.ctx.storage.put({ finals: this.finals, lastAt: this.lastAt });
    } else if (msg.type === 'clear') {
      await this.reset();
    } else return;

    this.broadcast(msg.type === 'clear' ? { type: 'clear' } : { type: msg.type, text });
  }

  async saveSettings(input) {
    const s = { ...this.settings };
    for (const [k, max] of Object.entries(SETTINGS_LIMITS))
      if (typeof input[k] === 'string') s[k] = input[k].trim().slice(0, max);
    if (Array.isArray(input.phrases))
      s.phrases = input.phrases.map(p => String(p).trim().slice(0, 100)).filter(Boolean).slice(0, 500);
    if (Array.isArray(input.corrections))
      s.corrections = input.corrections
        .filter(c => Array.isArray(c) && c[0])
        .map(([from, to]) => [String(from).trim().slice(0, 100), String(to ?? '').trim().slice(0, 100)])
        .filter(([from]) => from).slice(0, 500);
    this.settings = s;
    await this.ctx.storage.put('settings', s);
    this.broadcast({ type: 'settings', ...this.publicSettings() });
  }

  broadcast(obj) {
    const out = JSON.stringify(obj);
    for (const v of this.ctx.getWebSockets('view')) { try { v.send(out); } catch {} }
  }

  async reset() {
    this.finals = []; this.partial = ''; this.lastAt = 0;
    await this.ctx.storage.delete(['finals', 'lastAt']);
  }

  webSocketClose(ws, code) { try { ws.close(code, 'bye'); } catch {} }
  webSocketError(ws) { try { ws.close(1011, 'error'); } catch {} }
}
