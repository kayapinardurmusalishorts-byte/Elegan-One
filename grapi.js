/*!
 * GRapİ istemcisi: Elegan OneM mesaj API'si
 *
 * Kullanım (tarayıcıda):
 *   <script src="grapi.js"></script>
 *   GRapI.send({ key: "grapi-...", to: "#k7m2xq", text: "Merhaba!" });         // kimliği (#) bilinen kişi, grup ya da kulüp
 *   GRapI.send({ key: "grapi-...", to: "kisi@mail.com", text: "Merhaba!" });   // e-postası bilinen kişi
 *   GRapI.send({ key: "grapi-...", club: true, text: "Duyuru" });              // anahtara bağlı kulüp (to yazılmazsa)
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
 * bad_target, target_not_found, group_forbidden).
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

  g.GRapI = { endpoint: ENDPOINT, send: send };
})(typeof window !== "undefined" ? window : globalThis);
