/* OneM service worker: arka plan bildirimleri (Web Push) ve bildirim tıklamaları.
 * onem.html ile aynı klasörde durmalı (sw.js). Sayfa kapalıyken de mesaj bildirimi gelmesini sağlar.
 * Push yükü (Worker /push/send): { t: başlık, b: metin, tag: sohbet kimliği, c: sohbet kimliği }
 */
const PAGE = "onem.html";
const IOS = /iPhone|iPad|iPod/.test(self.navigator.userAgent) || (/Macintosh/.test(self.navigator.userAgent) && (self.navigator.maxTouchPoints || 0) > 1);

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

// Boş fetch dinleyicisi: ağ isteklerine karışmaz, ama eski Chrome sürümlerinde "uygulamayı yükle" ölçütünü sağlar
self.addEventListener("fetch", () => {});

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
    const seen = wins.some(w => w.visibilityState === "visible" && w.focused);
    // iOS/iPadOS: her push'ta bildirim gösterilmezse Apple birkaç sessiz push sonrası aboneliği iptal eder.
    // Uygulama ekrandayken bildirimi gösterip hemen kapatırız (sayfa kendi bildirimini zaten gösteriyor).
    if (seen && !IOS) return;
    await self.registration.showNotification(title, {
      body: String(d.b || "").slice(0, 160),
      tag,
      renotify: true,
      silent: seen,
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
});
