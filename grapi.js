/*!
 * GRapİ istemcisi: Elegan OneM mesaj API'si
 *
 * Kullanım (tarayıcıda):
 *   <script src="grapi.js"></script>
 *   GRapI.send({ key: "grapi-...", to: "#k7m2xq", text: "Merhaba!" });         // kimliği (#) bilinen kişi, grup ya da kulüp
 *   GRapI.send({ key: "grapi-...", to: "kisi@mail.com", text: "Merhaba!" });   // e-postası bilinen kişi
 *   GRapI.send({ key: "grapi-...", club: true, text: "Duyuru" });              // anahtara bağlı kulüp (to yazılmazsa)
 *   GRapI.ask({ key: "grapi-...", text: "Pembe bir kedi çiz" }).then(function (d) {  // Sirius (#sirius): sohbet ya da görsel
 *     if (d.image) document.querySelector("img").src = d.image; else console.log(d.reply);
 *   });
 *
 * Anahtar türleri:
 *   grapi-<28>    herkese açık anahtar: frontend'e konabilir. Site adresi yazılıysa yalnızca o adresten çalışır;
 *                 site adresi boşsa her yerden çalışır ama yalnızca #sirius'a (GRapI.ask) erişir.
 *   grapi-sk-<40> gizli anahtar: yalnızca sunucuda (Node vb.) kullan, ASLA tarayıcı koduna koyma. Site adresi aranmaz.
 *                 Sunucuda: GRapI.send({ key: process.env.GRAPI_SECRET, to: "#k7m2xq", text: "Merhaba" })
 *                 (Node 18+ ile bu dosyayı require edebilirsin; fetch yerleşiktir.)
 *
 * Kimlikleri OneM'de Ayarlar > Guite > GRapİ > Kimlikler bölümünde görürsün (kişi, grup, kulüp).
 * Kimlik sabittir ve rastgeledir; gruba ve kulübe yalnızca yöneticisi olduğun yerlere gönderebilirsin.
 *
 * Anahtarı OneM'de Ayarlar > Guite > GRapİ bölümünden alırsın.
 * Anahtar yalnızca kaydettiğin site adresinden (domain) çalışır; bu yüzden
 * kodun içinde görünmesi güvenlik sorunu değildir.
 *
 * GRapI.send() bir Promise döndürür. Başarıda { ok: true, ... }, hatada Error fırlatır;
 * error.message hata kodudur (ör. domain_mismatch, invalid_key, rate_limited,
 * bad_target, target_not_found, group_forbidden, open_key_scope).
 *
 * GRapI.ask(o): Sirius'a sorar. o = { key, text } ya da { key, messages: [{role, content}], mode: "auto"|"chat"|"image", name }.
 * Yanıt: { reply, type: "chat" | "image", image?, prompt? }. image bir data:image/jpeg;base64 adresidir.
 */
(function (g) {
  var ENDPOINT = "https://sirius.kayapinardurmusalishorts.workers.dev/grapi/send";

  function send(o) {
    o = o || {};
    return fetch(GRapI.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: o.key, to: o.to, club: o.club === true, text: o.text })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok || d.error) throw new Error(d.error || ("http_" + r.status));
        return d;
      });
    });
  }

  function ask(o) {
    o = o || {};
    var b = { key: o.key, to: "#sirius" };
    if (o.messages) b.messages = o.messages; else b.text = o.text;
    if (o.mode) b.mode = o.mode;
    if (o.name) b.name = o.name;
    return fetch(GRapI.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(b)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok || d.error) throw new Error(d.error || ("http_" + r.status));
        return d;
      });
    });
  }

  g.GRapI = { endpoint: ENDPOINT, send: send, ask: ask };
  if (typeof module !== "undefined" && module.exports) module.exports = g.GRapI;
})(typeof window !== "undefined" ? window : globalThis);
