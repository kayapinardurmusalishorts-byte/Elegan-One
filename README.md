<p align="center"><img src="logo/sirius.png" alt="Sirius" width="96"></p>

# Elegan OneM

![sürüm](https://img.shields.io/badge/s%C3%BCr%C3%BCm-2.27.0-7c5cff) ![web](https://img.shields.io/badge/web-ba%C4%9F%C4%B1ml%C4%B1l%C4%B1ks%C4%B1z-2fd6b5) ![ai](https://img.shields.io/badge/Sirius-yapay%20zek%C3%A2-3fb8e8)

**v2.27.0 "Ryoiki Tenkai"**

Kaynak kod: https://github.com/kayapinardurmusalishorts-byte/Elegan-One

OneM, [Elegan](https://elegan-one.vercel.app) tarafından geliştirilen, bağımlılıksız bir web mesajlaşma uygulamasıdır. Kişi sohbetleri, gruplar, kulüpler, herkese açık **One Chat**, sesli/görüntülü aramalar, yapay zekâ asistanı **Sirius** ve mesaj API'si **GRapİ** içerir.

> English: OneM is a dependency-free web messenger (DMs, groups, clubs, a public weekly chat, WebRTC calls) with an AI assistant (Sirius) and a message API (GRapİ). The GRapİ guide, example and usage policy are below; setup notes are at the bottom of this page.

## Bir bakışta

```mermaid
flowchart LR
  U([Kullanıcı]) --> I[index.html<br/>giriş ve kayıt]
  I -->|giriş varsa<br/>anında| O[onem.html<br/>OneM]
  O <--> F[(Firebase<br/>Auth + Firestore)]
  O <-->|WebRTC| P([Karşı taraf])
  O --> W[Cloudflare Worker<br/>Sirius + GRapİ]
  W --> A{{Yapay zekâ}}
  S[sw.js] -.arka plan bildirimi.-> O
```

```text
Ayarlar (tam ekran)
┌────┬─────────────────────────────────┐
│ Hs │  Seçili ayar sayfası            │
│ Gr │  (Hesabım, Görünüm, Bildirim,   │
│ Bl │   Engellenenler, Sohbet listesi)│
│ En │                                 │
└────┴─────────────────────────────────┘
  ↑ soldaki simge menüsü bilgisayarda kendiliğinden gizlenir, üzerine gelince açılır
```

| Adres | Açılan ekran |
|---|---|
| `#sirius`, `#onechat` | Sirius sohbeti, One Chat |
| `#kişi@mail.com` | O kişiyle sohbet (GRapİ'nin e-posta hedefiyle aynı) |
| `#kulüp-kimliği` | Kulüp (GRapİ kimliğiyle aynı) |
| `#grup/<id>` | Grup |
| `#ayarlar/hesabim`, `/gorunum`, `/bildirim`, `/engellenenler`, `/listeler`, `/hakkinda` | Ayarlar sayfaları |
| `#kisiler`, `#gruplar`, `#kulupler` | Süzülmüş sohbet listesi |
| `#yeni-grup`, `#grapi` | Yeni grup, GRapİ |

## İçindekiler

- [Özellikler](#özellikler)
- [Mimari](#mimari)
- [Dosyalar](#dosyalar)
- [GRapİ: kullanım kılavuzu](#grapi-kullanım-kılavuzu)
- [GRapİ: basit örnek (butonla mesaj)](#grapi-basit-örnek-butonla-mesaj)
- [GRapİ'nin kodu nerede?](#grapinin-kodu-nerede)
- [GRapİ API kullanım politikası](#grapi-api-kullanım-politikası)
- [Kurulum](#kurulum)
- [Yeni stil eklemek](#yeni-stil-eklemek)

---

## Özellikler

**Sohbet**
- Kişi sohbetleri, gruplar (davet bağlantısıyla), kulüpler ve herkese açık One Chat
- Yanıtlama, düzenleme, herkesten silme, tepkiler, yazıyor göstergesi, okundu bilgisi
- Engelleme, bildirimler ve ses ayarları
- Tembel yükleme: mesajlar sayfa sayfa gelir, yukarı kaydırdıkça eskiler yüklenir; her sohbet en son mesajdan açılır
- Türkçe ve İngilizce arayüz

**Aramalar**
- WebRTC ile sesli ve görüntülü arama, sinyalleşme Firestore üzerinden
- Grup aramaları

**Sirius (yapay zekâ asistanı)**
- Kendi özel sohbeti vardır
- Her sohbette (kişi, grup, kulüp, One Chat) yazma kutusunun solundaki Sirius logosuyla ya da mesaja `@Sirius` yazarak çağrılır
- Sohbeti okur, yorum yapar ya da çizim yapar; cevabı **Sirius** adıyla, ayrı renkli bir balonla gönderir
- Siyaset, cinsellik ve din konularında konuşmaz; uygunsuz çizim isteklerini reddeder
- **Sesli konuşma ve Seslendir:** Sirius sohbetinde mikrofona dokunup konuşursun (tarayıcının konuşma tanıması yazıya çevirir), cevap tarayıcının sesiyle okunur; başlıktaki hoparlör düğmesi sesli cevabı kalıcı açar/kapatır. Bir mesaja uzun basınca menüde "Seslendir" çıkar
- Çizdiği her resmin sağ altına yarı saydam, renksiz Sirius logosu işlenir; resim indirilse de logo kalır

**GRapİ (mesaj API'si)**
- Sitenden ya da kodundan OneM'deki bir kişiye, gruba veya kulübe mesaj gönderir
- Her kişi, grup ve kulübün rastgele ve **sabit bir kimliği** (`#k7m2xq` gibi) vardır; hedef kodda kimlikle ya da e-postayla seçilir
- Gelen mesajlar **BOT** rozetiyle ve ayrı renkli balonla gösterilir; bot sohbetlerine yanıt yazılamaz
- Kulüp mesajları kulübün adıyla, grup mesajları bot adıyla gelir
- Anahtar Ayarlar > Guite > GRapİ bölümünden alınır. Site adresi zorunludur ve **Public + Private** anahtar aynı adla tek seferde oluşur: Public yalnızca kayıtlı site adresinden çalışır, Private (`grapi-sk-`) sunucu içindir ve adres kontrolü yoktur
- Kimlikler aynı ekrandaki **Kimlikler** bölümünde görünür ve kopyalanır
- GRapİ ekranı tam ekrandır: solda anahtar alma ve Kimlikler, sağ üstte kılavuz / API kodu / politika sekmeleri, sağ altta **AI ajan mı kullanıyordunuz?** bölümü (yapay zeka ajanına tüm kuralları, sınırları ve kullanımı anlatan `grapi.endat` düz metin dosyasını indirir ya da kopyalar)
- Kullanım kılavuzu, kaynak kod bilgisi ve kullanım politikası uygulamanın içinde de (Ayarlar > Guite > GRapİ) bulunur

**Ayarlar ve gezinme**
- Tam ekran Ayarlar: solda bilgisayarda kendiliğinden gizlenen menü, sağda seçili sayfa (telefonda üstte şerit)
- Hesabım sayfası OneM'in kendi ekranıdır: fotoğraf, ad ve soyad, bağlı servisler, şifre sıfırlama, çıkış
- Adres çubuğu her ekranı gösterir (`#sirius`, `#kişi@mail.com`, `#ayarlar/gorunum` ...); bağlantı açılınca o ekran açılır
- Ayarlar'daki arama kutusu menüyü süzer; yöneticiyseniz `onerest` yazmak One Chat'i herkes için sıfırlar (Firestore'da `admins/{uid}` belgesi gerekir)

**Giriş**
- Google, GitHub ve diğer servislerle hem giriş hem kayıt: ilk gelen kişi ad, soyad ve yaşını onaylar, vazgeçerse hesap silinir
- `index.html`, girişi olan kullanıcıyı hiçbir şey göstermeden `onem.html`'e yönlendirir

**Görünüm**
- Koyu / açık tema (Hakkında turu da temaya uyar)
- Dört stil: **Classic**, **Aurora**, **İznik**, **Cylnt**
- Kişiye özel mesaj renkleri
- Seçilen stil Firebase'de `users/{uid}.style` alanına kaydedilir ve her cihazda geçerli olur
- İlk açılışta (ve her büyük güncellemeden sonra bir kez) sürüm ve yenilikleri görsellerle anlatan tanıtım turu açılır; ilk ekran PNG olarak indirilebilir. Ayarlar > Hakkında sayfası tüm özellikleri listeler, tanıtımı oradan yeniden izleyebilirsin; ikisi de seçili stile ve temaya uyar

---

## Mimari

| Katman | Teknoloji |
| --- | --- |
| Giriş sayfası | `index.html` (Elegan One girişi, Firebase Authentication) |
| Uygulama | Tek dosya: `onem.html` (HTML + CSS + JavaScript, derleme yok) |
| Veritabanı | Cloud Firestore (`firestore.rules` ile korunur) |
| Aramalar | WebRTC, sinyalleşme Firestore'da |
| API köprüsü | Cloudflare Worker (`workers.js`): Sirius ve GRapİ |
| Sohbet modeli | Groq (varsayılan: `openai/gpt-oss-20b`) |
| Görsel üretimi | Cloudflare Workers AI (`@cf/black-forest-labs/flux-1-schnell`) |
| Sesli konuşma ve okuma | Tarayıcının kendi özellikleri (Web Speech API), dış servis yok |
| Barındırma | Vercel (statik) |

Sirius isteği: istemci → Worker (Firebase kimlik belirtecini doğrular) → Groq veya Workers AI → istemci. Groq anahtarı yalnızca Worker'da gizli değişken olarak durur.

GRapİ isteği: site → Worker `/grapi/send` (anahtarı ve site adresini doğrular, `to` hedefini çözer: kimlik için `ids/{kimlik}` kaydını okur) → Firestore REST (servis hesabıyla yazar) → alıcının uygulaması.

## Dosyalar

```
index.html         Giriş sayfası (Elegan One)
onem.html          Mesajlaşma uygulaması (Guite > GRapİ ekranı dahil)
workers.js         Sirius, GRapİ API'si ve Web Push (Cloudflare Worker; kimlik / e-posta hedef çözümleme dahil)
sw.js              Service worker: uygulama kapalıyken bildirim (onem.html ile aynı klasöre koy)
grapi.js           GRapİ istemci kütüphanesi (isteğe bağlı kısayol)
grapi-ornek.html   Hedefi (kulüp, #kimlik ya da e-posta) değiştirilebilen, butonla deneme mesajı gönderen örnek sayfa
firestore.rules    Firestore güvenlik kuralları (ids kimlik kayıtları dahil)
logo/sirius.png    Sirius logosu
README.md
```

---

## Bildirimler (arka plan, Web Push)

Mesaj bildirimi uygulama kapalıyken de gelir. Akış: mesajı gönderen uygulama Worker'a `POST /push/send` ile haber verir, Worker alıcının tarayıcı aboneliklerine şifreli bildirim yollar, `sw.js` bildirimi gösterir.

- Uygulama açık ve ekrandaysa bildirimi sayfa kendisi yönetir (ses, rozet). Arka plandaysa `sw.js` gösterir; push gelmezse sayfa yedek olarak kendisi gösterir.
- Bildirime dokununca ilgili sohbet açılır. Okunan sohbetlerin bildirimleri kaldırılır.
- Okunmamış sayısı sekme başlığında, sekme simgesinde ve (destekleyen cihazlarda) uygulama simgesinde görünür.
- Sohbet listesinde izin verilmemişse "Mesajları kaçırma" şeridi çıkar; Ayarlar menüsündeki Bildirimler düğmesi aynı işi yapar. Çıkış yapınca bu cihazın aboneliği silinir.
- Abonelikler `users/{uid}/push/{id}` altında tutulur (kurallar yalnızca sahibine açar). GRapİ ile kişiye ya da gruba giden mesajlar da bildirim üretir.
- Sınırlar: gönderen başına dakikada 60 bildirim isteği, grupta en fazla 12 alıcı, alıcı başına en fazla 3 cihaz. Kulüp mesajları bildirim üretmez.
- iPhone/iPad'de Web Push yalnızca ana ekrana eklenmiş (PWA) uygulamada çalışır.

**Kurulum:** `sw.js` dosyasını `onem.html` ile aynı klasöre yükle. Worker'a şu gizli değişkenleri ekle: `VAPID_PUBLIC`, `VAPID_PRIVATE`, istersen `VAPID_SUBJECT` (örn. `mailto:sen@site.com`). `onem.html` içindeki `VAPID_PUB` sabiti `VAPID_PUBLIC` ile aynı olmalı. Yeni bir anahtar çifti üretmek için:

```bash
node -e 'const c=require("crypto"),k=c.generateKeyPairSync("ec",{namedCurve:"prime256v1"}).privateKey.export({format:"jwk"}),b=s=>Buffer.from(s,"base64url");console.log("public",Buffer.concat([Buffer.from([4]),b(k.x),b(k.y)]).toString("base64url"));console.log("private",k.d)'
```

## GRapİ: kullanım kılavuzu

GRapİ, sitenden ya da kodundan OneM'e mesaj göndermeni sağlayan API'dir. Mesajlar alıcıya **BOT** rozetiyle gelir. Hedefi kodda serbestçe değiştirebilirsin (`to` alanı):

- Kimliği (`#xxxxxx`) bilinen bir **kişi, grup ya da kulüp**
- E-postası bilinen bir **kişi**
- `to: "#sirius"` ile **Sirius yapay zekâsı**: mesaj yazılmaz, sohbet ya da görsel cevabı doğrudan yanıtta döner
- `to` yazmazsan ve `club: true` yazarsan anahtarına bağladığın **kulüp** (mesaj kulübün adıyla görünür)

### 1. Anahtar almak
1. OneM'de **Ayarlar > Guite > GRapİ** bölümünü aç.
2. **Bot adı** yaz. Alıcı mesajı bu adla görür.
3. **Site adresini** yaz (örn. `ornek.com`). Anahtar yalnızca bu adresten ve alt alan adlarından çalışır (`shop.ornek.com` gibi). Site adresi zorunludur.
4. Anahtara bağlı kulübe `club: true` ile mesaj atacaksan yöneticisi olduğun bir kulüp seç. Kimlikle hedeflemek için kulüp seçmen gerekmez.
5. **Public + Private anahtar al**'a dokun; iki anahtar aynı adla oluşur. Anahtar `grapi-` ile başlar (örn. `grapi-Ab3dEf...`). **Kopyala** düğmesi anahtarı panoya alır ve düğmede "Kopyalandı" yazar. Sunucu için gizli anahtar `grapi-sk-` ile başlar ve yalnızca bir kez gösterilir.

En fazla 10 anahtar (5 çift) alınabilir. Anahtar kodun içinde herkese görünür durabilir; güvenlik site adresi kontrolündedir. Anahtarı istediğin an **Sil** ile iptal edebilirsin.

### 2. Mesaj göndermek
İstek, kayıtlı site adresinden açılan bir sayfadan `POST` ile şu adrese gider:

```
https://sirius.kayapinardurmusalishorts.workers.dev/grapi/send
```

**Kişiye (e-posta ile):**

```js
fetch("https://sirius.kayapinardurmusalishorts.workers.dev/grapi/send", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ key: "grapi-...", to: "kisi@mail.com", text: "Merhaba!" })
}).then(r => r.json()).then(console.log);
```

**Anahtara bağlı kulübe:**

```js
//   body: JSON.stringify({ key: "grapi-...", club: true, text: "Duyuru" })
```

**Kimlikle (kişi, grup ya da kulüp):**

```js
//   body: JSON.stringify({ key: "grapi-...", to: "#k7m2xq", text: "Duyuru" })
```

`grapi.js` ile kısaca:

```html
<script src="grapi.js"></script>
<script>
  GRapI.send({ key: "grapi-...", to: "#k7m2xq", text: "Merhaba!" });        // kişi, grup ya da kulüp (kimlikle)
  GRapI.send({ key: "grapi-...", to: "kisi@mail.com", text: "Merhaba!" });  // kişi (e-postayla)
  GRapI.send({ key: "grapi-...", club: true, text: "Duyuru" });             // anahtara bağlı kulüp
</script>
```

### Anahtar türleri (herkese açık ve gizli)

| | Herkese açık anahtar | Gizli anahtar |
| --- | --- | --- |
| Biçim | `grapi-` + 28 harf/rakam | `grapi-sk-` + 40 harf/rakam |
| Nereye konur | Frontend (tarayıcı) kodu | Yalnızca sunucu (backend), ortam değişkeni |
| Site adresi kontrolü | Var, adres zorunlu (`domain_required`, `domain_mismatch`, `origin_required`) | Yok, `Origin` aranmaz |
| Hedefler | Kişi, grup, kulüp, e-posta, `#sirius` (adres yazılıysa) | Hepsi |
| Genel sınır | Dakikada 30 istek | Dakikada 120 istek |
| Saklama | Anahtarın kendisi `grapi/{anahtar}` | Yalnızca SHA-256 özeti `grapi/sk_{özet}`; ham anahtar hiçbir yerde saklanmaz, oluşturulurken bir kez gösterilir |

Gizli anahtarı asla frontend koduna, herkese açık depoya ya da istemciye koyma; sızarsa sil ve yenisini al. Sunucudan örnek:

```js
// Node.js 18+: Origin gerekmez
const r = await fetch("https://sirius.kayapinardurmusalishorts.workers.dev/grapi/send", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ key: process.env.GRAPI_SECRET, to: "#k7m2xq", text: "Siparişin hazır" })
});
console.log(await r.json());
```

### Sirius (#sirius): sohbet ve görsel

`to` alanına `"#sirius"` yazarsan mesaj OneM'e yazılmaz; Sirius'un cevabı doğrudan yanıt olarak döner. `#sirius` ayrılmış bir kimliktir, kimseye atanmaz.

```js
// Herkese açık anahtarla, frontend'den
fetch("https://sirius.kayapinardurmusalishorts.workers.dev/grapi/send", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ key: "grapi-...", to: "#sirius", text: "Pembe bir kedi çiz" })
}).then(r => r.json()).then(d => {
  if (d.image) document.querySelector("img").src = d.image;   // data:image/jpeg;base64,...
  else console.log(d.reply);
});
```

| Alan | Açıklama |
| --- | --- |
| `text` | Tek mesaj (en fazla 1000 karakter) |
| `messages` | Geçmişli sohbet: `[{ role: "user" \| "assistant", content }]`, en fazla 20, sonuncusu `user` olmalı (`text` yerine) |
| `mode` | `"auto"` (varsayılan: "çiz", "draw", "resim yap" gibi istekler görsel olur), `"chat"` (hep metin), `"image"` (hep görsel) |
| `name` | İsteğe bağlı kullanıcı adı |

Yanıt: sohbette `{ ok: true, target: "sirius", type: "chat", reply }`, görselde `{ ok: true, target: "sirius", type: "image", reply, image, prompt }`. `image`, doğrudan `img.src` olarak kullanılan bir `data:image/jpeg;base64,...` adresidir. Görselin devamı için ("pembe olsun") `messages` içine önceki yanıtı asistan mesajı olarak `"İşte çizimin. [Görsel çizildi: " + prompt + "]"` biçiminde ekle. Sirius siyaset, cinsellik ve din konularında konuşmaz, uygunsuz görselleri çizmez. Sirius için Worker'da `GROQ_API_KEY` ve görsel için `AI` (Workers AI) bağlantısı gerekir.

Sınırlar: herkese açık anahtarda dakikada 20 sohbet + 5 görsel; gizli anahtarda dakikada 60 sohbet + 20 görsel. Hata kodları: `no_message` (400), `server_not_configured` (500), `image_not_configured`, `image_failed`, `image_prompt_failed`, `empty`, `upstream_*` (502).

### Kimlikler (#xxxxxx)

Her kişi, grup ve kulübün rastgele ve **sabit** bir kimliği vardır. Kimlik bir kez atanır, hiçbir zaman değişmez ve silinemez.

- **Biçim:** `#` ve 6 küçük harf ya da rakam (`^#[a-z0-9]{6}$`), örn. `#k7m2xq`. Büyük harfle yazılsa da Worker küçük harfe çevirir.
- **Nerede görürsün:** OneM > Ayarlar > Guite > GRapİ > **Kimlikler**. Burada "Ben" (kişi), yöneticisi olduğun kulüpler ve gruplar listelenir; her satırda ad, tür (Kişi / Kulüp / Grup), kimlik ve **Kopyala** düğmesi vardır. Kimlik yoksa bu ekran açılınca üretilir (bu sırada "…" görünür).
- **Ne zaman atanır:** kişi için girişte otomatik; kulüp ve grup için, yöneticisi olan kullanıcı Kimlikler bölümünü açtığında.
- **Kayıt:** Firestore'da `ids/{kimlik}` belgesi `{ type: "user" | "club" | "group", ref, created }` olarak yalnızca bir kez yazılabilir (güncelleme ve silme yok). İlgili belgeye de `pid` alanı yazılır: `users/{uid}.pid`, `clubs/{anahtar}.pid`, `groups/{gid}.pid`. Çakışma olursa kurallar yazımı reddeder ve uygulama en fazla 8 kez yeni kod dener.
- **Hedef çözümleme sırası (Worker):** `to` boşsa → `club: true` ise anahtara bağlı kulüp, değilse `no_target`. `to` `#` ile başlıyorsa → kimlik. `to` içinde `@` varsa → e-posta. 20-40 karakterlik düz uid de kabul edilir (eski davranış).
- **Kim kime gönderebilir:**
  - **Kişi kimliği:** herkes gönderebilir; alıcı botu engelleyebilir (`delivered: false`).
  - **Kulüp kimliği:** yalnızca anahtar sahibi kulübün sahibi ya da yöneticisiyse (`club_forbidden`).
  - **Grup kimliği:** yalnızca anahtar sahibi grubun sahibi ya da yöneticisiyse **ve** grubun üyesiyse (`group_forbidden`). Mesaj bot adıyla gruba yazılır ve (en fazla 15) üyenin sohbet listesinde okunmamış sayısı artar.
- **Tarama sınırı:** bulunamayan hedef denemeleri (`user_not_found`, `target_not_found`) anahtar başına dakikada 10 ile sınırlıdır; aşılırsa `rate_limited` (429) döner.

Örnekler:

```js
// Gruba (anahtar sahibi grubun yöneticisi ve üyesi olmalı)
GRapI.send({ key: "grapi-...", to: "#g4t9wz", text: "Toplantı 15:00'te" });

// Kulübe, anahtarda kulüp bağlı olmasa da (anahtar sahibi kulübün yöneticisi olmalı)
GRapI.send({ key: "grapi-...", to: "#c8h2nb", text: "Yeni duyuru var" });
```

### 3. İstek alanları

| Alan | Zorunlu | Açıklama |
| --- | --- | --- |
| `key` | Evet | GRapİ anahtarın (`grapi-...`) |
| `text` | Evet | Mesaj metni, en fazla 1000 karakter |
| `to` | Hedef için (yoksa `club: true` gerekir) | `"#k7m2xq"` (kişi, grup ya da kulüp kimliği) **veya** `"kisi@mail.com"` (OneM'e kayıtlı e-posta) |
| `messages`, `mode`, `name` | Yalnızca `#sirius` için (yukarıya bak) |
| `club` | `to` yoksa | `to` yazmazsan ve `true` yazarsan mesaj anahtarına bağlı kulübe gider (eski davranış) |

### 4. Yanıtlar

| Durum | `error` | Anlamı |
| --- | --- | --- |
| 200 | (yok) | `{ ok: true }`. Kişi mesajında `delivered: false` görürsen alıcı botu engellemiştir |
| 400 | `bad_json`, `no_text`, `no_target` | Eksik ya da hatalı istek |
| 400 | `bad_target` | `#` ile başlayan hedefin biçimi hatalı (`#` + 6 küçük harf/rakam olmalı) |
| 401 | `invalid_key` | Anahtar geçersiz ya da silinmiş |
| 403 | `domain_mismatch` | İstek kayıtlı site adresinden gelmiyor |
| 403 | `origin_required` | İstek tarayıcıdan gelmiyor |
| 403 | `domain_required` | Herkese açık anahtarda site adresi yok; silip yeniden al |
| 403 | `no_club`, `club_forbidden` | Anahtara kulüp bağlı değil ya da kulübün sahibi/yöneticisi değilsin |
| 403 | `group_forbidden` | Grubun sahibi/yöneticisi ya da üyesi değilsin |
| 404 | `user_not_found` | Bu e-posta OneM'e kayıtlı değil |
| 404 | `target_not_found` | Bu kimlikte kişi, grup ya da kulüp yok |
| 400 | `no_message` | `#sirius` için son mesaj `user` olmalı |
| 502 | `image_not_configured`, `image_failed`, `image_prompt_failed`, `empty`, `upstream_*` | `#sirius`: yapay zekâ ya da görsel servisi yanıt vermedi |
| 429 | `rate_limited` | Çok sık gönderim ya da çok fazla bulunamayan hedef denemesi |
| 500 | `server_not_configured` | Worker'da `FIREBASE_SA` eksik |
| 502 | `upstream_*` | Firestore tarafında geçici hata |

### 5. Sınırlar
- Anahtar başına dakikada 30 istek
- Aynı kişiye dakikada 5 mesaj, aynı kulübe ya da gruba dakikada 20 mesaj
- Bulunamayan hedef denemeleri (`user_not_found`, `target_not_found`) anahtar başına dakikada 10 (kimlik/e-posta taramasını zorlaştırmak için)
- `#sirius`: herkese açık anahtarda dakikada 20 sohbet + 5 görsel; gizli anahtarda dakikada 60 sohbet + 20 görsel
- Genel istek sınırı: herkese açık anahtarda dakikada 30, gizli anahtarda dakikada 120
- Mesaj başına en fazla 1000 karakter

### 6. Alıcı ne görür?
Kişi, bot adının yanında **BOT** rozeti olan ayrı bir sohbet görür; bota yanıt yazamaz ama botu **Engelle** düğmesiyle engelleyebilir. Kulüp üyeleri mesajı kulübün adıyla, grup üyeleri bot adıyla ve BOT rozetiyle görür.

### 7. Sorun giderme
- `domain_mismatch`: sayfayı anahtarda yazan adresten açtığından emin ol.
- `invalid_key`: anahtarı baştan sona, `grapi-` dahil kopyaladığını kontrol et.
- `user_not_found`: alıcı OneM'e bu e-postayla giriş yapmış olmalı.
- `target_not_found`: kimliği Ayarlar > Guite > GRapİ > Kimlikler bölümünden kopyaladığını kontrol et.
- `group_forbidden` / `club_forbidden`: yalnızca yöneticisi olduğun yere (grup için ayrıca üyesi olduğun yere) gönderebilirsin.
- `rate_limited`: bulunamayan hedefleri art arda denemiş olabilirsin; bir dakika bekle.
- `server_not_configured`: Cloudflare Worker'a `FIREBASE_SA` secret'ını ekle (aşağıdaki Kurulum bölümü).

---

## GRapİ: basit örnek (butonla mesaj)

Butona basınca **Elegan News** kulübüne **"GRapİ Bot mesaj deneme"** mesajını gönderen en kısa sayfa:

```html
<button id="gonder">Elegan News'e deneme mesajı gönder</button>
<p id="durum"></p>

<script>
  const KEY = "grapi-...";   // Ayarlar > Guite > GRapİ'den aldığın anahtar (Elegan News kulübüne bağlı)
  const ENDPOINT = "https://sirius.kayapinardurmusalishorts.workers.dev/grapi/send";

  document.getElementById("gonder").onclick = async () => {
    const durum = document.getElementById("durum");
    durum.textContent = "Gönderiliyor…";
    try {
      const r = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: KEY, club: true, text: "GRapİ Bot mesaj deneme" })
      });
      const j = await r.json();
      durum.textContent = j.ok ? "Gönderildi ✓" : "Hata: " + j.error;
    } catch (e) {
      durum.textContent = "Bağlantı hatası";
    }
  };
</script>
```

Hazır, düzenli bir sürüm için `grapi-ornek.html` dosyasına bak: dosyanın en üstündeki `HEDEF` değişkenine (`"club"`, `"#kimlik"` ya da e-posta) ve sayfadaki **Hedef** kutusuna istediğini yazarak hedefi değiştirebilirsin; kutu boşsa ya da `club` ise `club: true`, aksi halde `to: HEDEF` gönderilir. Sayfayı anahtarı kaydederken yazdığın site adresinde yayınlaman gerekir; başka adreste `domain_mismatch` hatası alırsın.

---

## GRapİ'nin kodu nerede?

GRapİ'nin kodu açıktır ve bu depoda bulunur. Anahtarlar gizli değildir, kodda görünmeleri sorun olmaz.

| Dosya | Ne yapar |
| --- | --- |
| `workers.js` | Sunucu tarafı: anahtar ve site adresi doğrulaması, hedef çözümleme (kimlik / e-posta / kulüp), sınırlar, mesajın Firestore'a yazılması (`/grapi/send`) |
| `grapi.js` | Sayfana ekleyebileceğin küçük istemci kütüphanesi (`GRapI.send`) |
| `onem.html` | Ayarlar > Guite > GRapİ ekranı (anahtar yönetimi, Kimlikler bölümü, uygulama içi kılavuz ve politika) ve BOT rozetli mesaj görünümü |
| `grapi-ornek.html` | Hedefi değiştirilebilen (club / #kimlik / e-posta), butonla deneme mesajı gönderen örnek sayfa |
| `firestore.rules` | `grapi` koleksiyonu kuralları (anahtarı yalnızca sahibi görür) ve `ids` kimlik kayıtları ile `pid` alanı kuralları |

Gizli olan tek şey Worker'daki `FIREBASE_SA` (servis hesabı) ve `GROQ_API_KEY` değerleridir; bunlar koda yazılmaz, Cloudflare'de secret olarak durur.

---

## GRapİ API kullanım politikası

*Son güncelleme: 13 Aralık 2026.*

Bu politika, GRapİ'yi kullanarak Elegan OneM'e mesaj gönderen herkes için geçerlidir. GRapİ'yi kullanmaya başlamak bu politikayı kabul etmek anlamına gelir. Aynı metin uygulamada Ayarlar > Guite > GRapİ bölümünde de yer alır.

### 1. Amaç ve kapsam
GRapİ, site ve uygulama sahiplerinin OneM kullanıcılarına ya da yöneticisi oldukları kulüp ve gruplara bildirim ve duyuru göndermesi için vardır. Amaç; kullanıcıya fayda sağlayan, beklenen ve şeffaf mesajlaşmayı mümkün kılmak, kötüye kullanımı önlemektir.

### 2. Anahtarlar ve sorumluluk
- Anahtarı alan hesap, o anahtarla gönderilen her mesajdan sorumludur.
- Anahtar yalnızca kayıtlı site adresi için verilir. Başkasının sitesi için anahtar alamazsın.
- Anahtarı satamaz, kiralayamaz ya da başkalarının kullanımına açık bir hizmet olarak sunamazsın.
- Anahtar kötüye kullanıldıysa ya da sızdıysa hemen sil ve yenisini al.
- Hesap başına en fazla 10 anahtar alınabilir. Sınırı aşmak için yeni hesap açmak yasaktır.

### 3. İzin verilen kullanım
- Kendi siten ya da uygulaman için bildirimler (sipariş, durum, hatırlatma, uyarı)
- Yöneticisi olduğun kulübe ya da gruba duyuru
- Alıcının beklediği, işe yarar ve ilgili mesajlar

### 4. Yasaklı kullanım
- İstenmeyen toplu mesaj (spam), reklam yağmuru, zincir mesaj
- Dolandırıcılık, oltalama (phishing), yanıltıcı ya da sahte mesajlar; şifre, kart numarası ya da doğrulama kodu istemek
- Kötü amaçlı yazılım ya da zararlı bağlantı göndermek
- Taciz, tehdit, nefret söylemi, şiddet ya da yasa dışı içerik
- Cinsel içerik; çocuklara zarar verebilecek her türlü içerik
- Kendini bir kişi, kurum ya da Elegan'ın resmî hesabı gibi göstermek
- Başka hizmetleri, kulüpleri ya da kullanıcıları taklit etmek
- Alıcıların e-posta adreslerini toplamak ya da hangi e-postanın kayıtlı olduğunu tarayarak bulmaya çalışmak
- Kimlikleri (`#xxxxxx`) tahmin ederek ya da tarayarak hedef bulmaya çalışmak
- Gruba ya da kulübe, yöneticisi olmadığın yerlere mesaj göndermeye çalışmak
- Gizli anahtarı (`grapi-sk-`) frontend koduna, herkese açık depoya ya da istemciye koymak
- Sirius'u (`#sirius`) toplu ya da otomatik içerik üretmek, başkalarını rahatsız etmek veya yasaklı konularda içerik almak için kullanmak

### 5. Alıcı hakları
- Her GRapİ mesajı **BOT** rozetiyle görünür. Bu rozeti gizlemeye ya da kaldırmaya çalışamazsın.
- Alıcı botu istediği zaman engelleyebilir. Engellenen bota mesaj iletilmez. Engeli yeni anahtar ya da yeni bot adıyla aşmaya çalışmak ihlaldir.

### 6. Gönderim sınırları
- Anahtar başına dakikada 30 istek; aynı kişiye dakikada 5, aynı kulübe ya da gruba dakikada 20 mesaj; mesaj başına en fazla 1000 karakter.
- Bulunamayan hedef denemeleri anahtar başına dakikada 10 ile sınırlıdır.
- Sınırlar sistemi korumak için değişebilir. Sınırları aşmak ya da dolanmak yasaktır.

### 7. Kulüp ve grup mesajları
- Yalnızca yöneticisi olduğun kulübe ve grubuna (grup için ayrıca üyesi olmalısın) mesaj gönderebilirsin. Yöneticilikten ya da üyelikten çıkarsan gönderim durur.
- Kulüp ve grup üyelerini rahatsız etmemeye ve amaca uygun içerik göndermeye özen göster.

### 8. Gizlilik ve veri
- Gönderdiğin mesajlar OneM'in veritabanında saklanır. Kişi mesajını alıcı, kulüp mesajını kulüp üyeleri, grup mesajını grup üyeleri görür.
- Alıcının e-postası ya da kimliği yalnızca mesajı doğru yere ulaştırmak için kullanılır.
- Alıcının izni olmadan kişisel veri toplama. Mesajlarda şifre, kart numarası, kimlik numarası gibi hassas bilgi gönderme.

### 9. Güvenlik
- Site adresi kontrolü tarayıcının gönderdiği bilgiye dayanır. Bu kontrolü atlatmaya, anahtarları ya da kimlikleri tahmin etmeye ya da sistemde açık aramaya çalışmak yasaktır.
- Bir güvenlik açığı bulursan istismar etme; bu depo üzerinden (GitHub Issues) bildir.

### 10. Hizmet garantisi
- GRapİ "olduğu gibi" sunulur. Kesinti, gecikme ya da mesaj kaybı olabilir.
- Acil durum, sağlık, güvenlik alarmı gibi kritik mesajlar için tek başına kullanma.

### 11. Yaptırımlar
Politikayı ihlal edersen, önceden haber vermeden anahtarların silinebilir, gönderimin kısıtlanabilir ya da hesabın askıya alınabilir. Yasa dışı durumlar yetkili makamlara bildirilebilir.

### 12. Değişiklikler ve iletişim
Politika zaman zaman güncellenebilir; güncel sürüm bu dosyada ve uygulamada yer alır. Sorular ve bildirimler için bu depoyu kullan.

---

## Kurulum

### 1. Firebase
1. Bir Firebase projesi oluştur, **Authentication** ve **Cloud Firestore** özelliklerini aç.
2. `firestore.rules` içeriğini Firebase Konsolu > Firestore Database > **Rules** sekmesine yapıştırıp **Publish** de. (Kimlik sistemi `ids` koleksiyonu ve `pid` alanı kuralları için bu dosyanın güncel hâli şarttır; kuralları her güncellemede yeniden yayınla.)
3. Firebase yapılandırmasını `index.html` ve `onem.html` içindeki ilgili bölüme yaz.
4. GRapİ için Firebase Konsolu > **Project settings** > **Service accounts** > **Generate new private key** ile bir servis hesabı anahtarı (JSON) oluştur (aşağıdaki `FIREBASE_SA` için).

### 2. Cloudflare Worker (Sirius ve GRapİ)
1. `workers.js` dosyasını yeni bir Worker olarak yayınla. (Kimlik ve grup/kulüp hedefleri için Worker'ı her güncellemede yeniden dağıt.)
2. Worker > Settings > **Bindings** bölümünde **Workers AI** bağlantısı ekle, adı `AI` olsun (çizimler için gerekli).
3. Değişkenleri ayarla:

| Ad | Tür | Açıklama |
| --- | --- | --- |
| `GROQ_API_KEY` | **Secret** | Groq API anahtarı (Sirius için zorunlu) |
| `FIREBASE_SA` | **Secret** | Servis hesabı JSON'unun tamamı (GRapİ için zorunlu) |
| `FIREBASE_PROJECT_ID` | Değişken | Varsayılan: `elegan-one` |
| `MODEL` | Değişken | İsteğe bağlı, varsayılan `openai/gpt-oss-20b` |
| `IMAGE_MODEL` | Değişken | İsteğe bağlı, varsayılan FLUX.1 schnell |
| `APP_NAME` | Değişken | İsteğe bağlı, varsayılan `OneM` |
| `ALLOWED_ORIGINS` | Değişken | Sirius için izin verilen kaynaklar, virgülle ayrılır (varsayılan `*`; canlıda kendi alan adınla sınırla) |

4. Worker adresini `onem.html` içindeki `SIRIUS_URL` sabitine ve `grapi.js` içindeki `ENDPOINT` değerine yaz.

> Anahtarları asla koda yazma. `GROQ_API_KEY` ve `FIREBASE_SA` yalnızca Cloudflare'de secret olarak tutulmalıdır. Servis hesabı `.json` dosyasını depoya yükleme.

#### Kullanım Koşulları ve Gizlilik onayı

- `legal.html` Türkçe ve İngilizce Kullanım Koşulları ile Gizlilik Politikası (KVKK aydınlatma metni dahil) içerir. Dosyanın altındaki `CO` nesnesine şirket adını, iletişim e-postasını ve (KVKK m.10 için) adresi yaz.
- Kaydolurken onay kutusu işaretlenmeden hesap açılmaz; girişte ve sağlayıcı düğmelerinin altında bilgilendirme metni görünür. Hesabı güncel sürümü hiç kabul etmemiş her kullanıcı (eski hesaplar dahil) giriş sonrası onay ekranına yönlendirilir; `onem.html` de aynı kontrolü yapar. "Kabul etmiyorum" çıkış yaptırır (hiç onaylamamış yeni sağlayıcı hesabı silinir).
- Onay, `consents/<uid>` belgesine (`v` sürüm, `at` zaman, `l` dil) yazılır; kurallar yalnızca sahibine okuma/yazma verir. Metni değiştirdiğinde `index.html`, `onem.html` ve `legal.html` içindeki sürüm numarasını (`2026-12-19.2`) birlikte değiştir; herkesten yeniden onay istenir.
- **Yayınlama sırası:** önce `firestore.rules` yayınlanmalı, sonra sayfalar; aksi hâlde onay kaydı yazılamaz ve kimse onay ekranını geçemez.

#### Reddetme engeli (art arda 5 ret → 1 saat sessizlik)

Sirius art arda 5 kez cevap vermeyi reddederse (siyaset, cinsellik, din ya da uygunsuz çizim isteği) 5. reddetmede "Bu konuda yardımcı olamamakla birlikte sizinle şu an konuşmak istemiyorum, bu sohbeti sonlandırmak zorundayım." der ve o kullanıcıya 1 saat boyunca hiç cevap vermez. Aradaki her normal cevap sayacı sıfırlar; son reddetmeden 6 saat geçerse sayaç da sıfırlanır.

- Durum Worker'da, Firestore'daki `sirius_blocks/<uid>` belgesinde tutulur. Hesaba bağlı olduğu için cihaz, tarayıcı ya da oturum değişse de engel kalkmaz. Bu, push ve GRapİ için zaten kullanılan `FIREBASE_SA` secret'ını gerektirir; yoksa durum yalnızca Worker belleğinde tutulur ve kalıcı olmaz.
- Firestore kurallarında `sirius_blocks` için istemciye izin **verme** (servis hesabı kuralları aşar). İstemci bu koleksiyona dokunmaz.
- Reddetme, modelin cevabının başına koyduğu `[RED]` işaretiyle (Worker bu işareti siler) ve görsel reddi/NSFW durumlarıyla anlaşılır.
- Engelliyken özel Sirius sohbetinde yazılan mesajlara cevap gelmez, başlıkta bitiş saati görünür. Grup/kişi/kulüp sohbetlerinde de Sirius o kullanıcıya cevap vermez.

#### Sesli konuşma (tarayıcı)

Sesli konuşma ve sesli okuma tarayıcının kendi özellikleriyle çalışır: konuşma → yazı için `SpeechRecognition`, yazı → ses için `speechSynthesis`. Worker'a, anahtara ya da ek kuruluma gerek yoktur.

- Konuşma dili tarayıcının diline (`navigator.language`) göre ayarlanır; tarayıcı konuşma tanımayı desteklemiyorsa uyarı gösterilir (Safari ve Chrome destekler, Firefox desteklemez). Tanıma çoğu tarayıcıda cihazın ya da tarayıcı sağlayıcısının servisini kullanır, mikrofon izni ister.
- Cevabın dili yazıdan (yazı sistemi + sık kelimeler), olmazsa konuşulan dilden seçilir ve cihazdaki uygun ses kullanılır. Ses kalitesi cihazın yüklü seslerine bağlıdır.
- iOS/Safari sesin kullanıcı dokunuşuyla başlamasını ister; mikrofona, hoparlör düğmesine ya da "Seslendir"e dokunduğun anda ses kilidi açılır.
- Sesli mesajların (kayıtlı ses dosyalarının) yazıya çevrilmesi desteklenmez: tarayıcı yalnızca canlı mikrofonu dinleyebilir.

### 3. Yayınlama
Tüm dosyaları ve `logo/` klasörünü bir statik barındırmaya (Vercel, Netlify, GitHub Pages) yükle. Yerelde denemek için:

```bash
npx serve .
```

---

## Yeni stil eklemek

Stiller `<html>` etiketindeki `data-style` özelliğiyle seçilir ve yalnızca CSS değişkenleriyle çalışır:

1. `onem.html` içinde `:root[data-style=ad]` ve `:root[data-style=ad][data-theme=light]` kurallarını ekle.
2. `STYLES` dizisine yeni adı ve Görünüm penceresine bir kart ekle.
3. `firestore.rules` içindeki `style` doğrulamasına yeni adı ekle (`request.resource.data.style in [...]`).

## Sürüm

Güncel sürüm: **2.27.0, "Ryoiki Tenkai"**. Sürüm bilgisi `onem.html` içindeki `APP_FULL`, `APP_VER` ve `APP_MODEL` sabitlerinde tutulur.

Bu sürümde: Hakkında artık tam ekran değil, Ayarlar içinde stile, temaya ve dile göre kendiliğinden yenilenen bir sayfa (tüm özellikler gruplanmış), tanıtım ilk açılışta gösterilir ve stile uyar, `.endat` dosyasındaki eski sürüm numarası düzeltildi. Önceki sürümlerden: tam ekran Ayarlar, her ekran için adres bağlantıları, Public + Private anahtarın tek seferde ve zorunlu site adresiyle alınması, Sirius resimlerinde logo filigranı, diğer servislerle giriş ve kayıt, girişi olana anında yönlendirme, `onerest` ile One Chat sıfırlama ve temaya uyan yeni Hakkında turu.

## Lisans ve açık kaynak

OneM'in kaynak kodu **açık kaynaktır**: https://github.com/kayapinardurmusalishorts-byte/Elegan-One. Telif hakkı Elegan'a aittir. Kodu aşağıdaki şartlarla kullanabilir, kopyalayabilir, değiştirebilir ve dağıtabilirsin:

- **Dağıtım:** Kodu (değiştirilmiş ya da değiştirilmemiş) dağıtacaksan, dağıttığın sürümün kaynak kodunu da açık kaynak olarak yayımlamak zorundasın.
- **Atıf:** Kaynak kodun **Elegan'a ait olduğunu** belirtmelisin ve depo bağlantısını korumalısın.
- **Sahiplenme yasağı:** Projenin ya da bir bölümünün sana ait olduğunu hiçbir yerde iddia edemezsin. Kendi eklediğin değişiklikleri kendine ait olarak belirtebilirsin.
- **Taklit yasağı:** Uygulamanın, kullanıcıları kandırmak ya da dolandırmak amacıyla tam bir kopyasını yapmak yasaktır.

Elegan, Elegan One, OneM, Sirius ve GRapİ adları ile logoları Elegan'ın marka ve adlarıdır; resmî hizmetmiş gibi görünecek biçimde kullanılamaz. Aynı metin `legal.html` içindeki Kullanım Koşulları'nın 14. maddesinde yer alır.

> Not: Bu şartlar özel bir lisanstır. Projenin OSI tanımına göre "açık kaynak" sayılmasını istiyorsan şartları GPL-3.0 ya da AGPL-3.0 gibi hazır bir lisansa ve ayrı bir marka maddesine taşıyıp depoya `LICENSE` dosyası eklemelisin.
