/* OneM service worker: arka plan bildirimleri (Web Push) ve bildirim tıklamaları.
 * onem.html ile aynı klasörde durmalı (sw.js). Sayfa kapalıyken de mesaj bildirimi gelmesini sağlar.
 * Push yükü (Worker /push/send): { t: başlık, b: metin, tag: sohbet kimliği, c: sohbet kimliği }
 */
const PAGE = "onem.html";
const IOS = /iPhone|iPad|iPod/.test(self.navigator.userAgent) || (/Macintosh/.test(self.navigator.userAgent) && (self.navigator.maxTouchPoints || 0) > 1);

// Çevrimdışı kullanım: uygulama dosyaları önbellekte tutulur
const SHELL = "onem-shell-v1";
const FILES = ["onem.html", "codecard.js", "kar.js", "offlite.js", "manifest.json", "logo/onemap.png", "logo/onem_fav_w.png", ...["https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js", "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js", "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js"]];
self.addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open(SHELL);
  await Promise.allSettled(FILES.map(f => c.add(new Request(f, { cache: "reload" }))));
  await self.skipWaiting();
})()));
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || r.headers.has("range")) return;
  const lib = /^(www\.gstatic\.com|fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)$/.test(u.hostname);
  const own = u.origin === self.location.origin;
  if (!lib && !own) return;
  e.respondWith((async () => {
    const c = await caches.open(SHELL), nav = r.mode === "navigate";
    const hit = () => c.match(r, { ignoreSearch: nav });
    if (lib) { const h = await hit(); if (h) return h; }
    try {
      const res = await fetch(r);
      if (res.status === 200 || res.type === "opaque") c.put(r, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      const h = await hit();
      if (h) return h;
      throw err;
    }
  })());
});

// Kişi/grup fotoğrafları: sayfa postMessage ile verir, burada Cache API'de sohbet kimliğiyle saklanır
const AV = "onem-av";
const avReq = id => new Request(self.registration.scope + "__av/" + encodeURIComponent(id));
async function avGet(id) {
  try { const r = await (await caches.open(AV)).match(avReq(id)); return r ? await r.text() : ""; } catch (e) { return ""; }
}
// Fotoğraf yoksa baş harfli renkli daire (sayfadaki avatarla aynı renk)
async function letterIcon(name) {
  try {
    const c = new OffscreenCanvas(128, 128), g = c.getContext("2d");
    let h = 0; for (const ch of String(name || "?")) h = (h * 31 + ch.charCodeAt(0)) % 360;
    g.fillStyle = "hsl(" + h + " 42% 40%)"; g.beginPath(); g.arc(64, 64, 64, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.font = "600 64px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText((String(name || "?").trim()[0] || "?").toUpperCase(), 64, 68);
    const u = new Uint8Array(await (await c.convertToBlob({ type: "image/png" })).arrayBuffer());
    let s = ""; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
    return "data:image/png;base64," + btoa(s);
  } catch (e) { return ""; }
}

async function syncBadge() {
  try {
    if (!("setAppBadge" in self.navigator)) return;
    const n = (await self.registration.getNotifications()).length;
    if (n > 0) await self.navigator.setAppBadge(n); else await self.navigator.clearAppBadge();
  } catch (e) {}
}

self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { t: "OneM", b: e.data ? e.data.text() : "" }; }
  const title = String(d.t || "OneM").slice(0, 80);
  const tag = String(d.tag || d.c || "onem");
  e.waitUntil((async () => {
    // Uygulama açık ve ekranda ise bildirimi sayfa kendisi gösterir (ses, rozet, nokta)
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const who = String(d.n || (d.k === "group" && String(d.b || "").split(": ")[0]) || title);
    let icon = /^https:\/\//.test(d.i || "") ? d.i : ((d.u && await avGet("u:" + d.u)) || await avGet(d.c || tag));
    if (!icon) icon = (await letterIcon(who)) || "logo/onemap.png";
    const seen = wins.some(w => w.visibilityState === "visible" && w.focused);
    // iOS/iPadOS: her push'ta bildirim gösterilmezse Apple birkaç sessiz push sonrası aboneliği iptal eder.
    // Uygulama ekrandayken bildirimi gösterip hemen kapatırız (sayfa kendi bildirimini zaten gösteriyor).
    if (seen && !IOS) return;
    await self.registration.showNotification(title, {
      body: String(d.b || "").slice(0, 160),
      tag,
      icon,
      badge: "logo/onem_fav_w.png",
      renotify: true,
      silent: seen,
      requireInteraction: !!d.call,
      vibrate: d.call ? [300, 150, 300, 150, 300] : undefined,
      timestamp: Date.now(),
      data: { c: d.c || tag, at: Date.now() },
    });
    if (seen) {
      await new Promise(r => setTimeout(r, 600));
      (await self.registration.getNotifications({ tag })).forEach(n => n.close());
    }
    await syncBadge();
  })());
});

self.addEventListener("notificationclick", e => {
  const c = (e.notification.data && e.notification.data.c) || "";
  e.notification.close();
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const w = wins.find(x => x.url.includes(PAGE)) || wins[0];
    if (w) {
      await w.focus();
      w.postMessage({ type: "open", chat: c });
    } else {
      await self.clients.openWindow(new URL(PAGE, self.registration.scope).href + (c ? "#chat=" + encodeURIComponent(c) : ""));
    }
    await syncBadge();
  })());
});

self.addEventListener("notificationclose", e => e.waitUntil(syncBadge()));

// Tarayıcı aboneliği yenilerse yeniden abone ol; kayıt sayfa açılınca Firestore'a yazılır
self.addEventListener("pushsubscriptionchange", e => {
  e.waitUntil((async () => {
    try {
      const old = e.oldSubscription;
      if (old && old.options) await self.registration.pushManager.subscribe(old.options);
    } catch (err) {}
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    wins.forEach(w => w.postMessage({ type: "resub" }));
  })());
});

self.addEventListener("message", e => {
  const m = e.data || {};
  if (m.type === "badge") e.waitUntil(syncBadge());
  else if (m.type === "av" && m.id && typeof m.data === "string" && /^data:image\//.test(m.data))
    e.waitUntil(caches.open(AV).then(c => c.put(avReq(m.id), new Response(m.data))).catch(() => {}));
});
