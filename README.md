# Elegan OneM

**v1.56.8 "Shamak"**

Kaynak kod: https://github.com/kayapinardurmusalishorts-byte/Elegan-One

OneM, [Elegan](https://elegan-one.vercel.app) tarafından geliştirilen, bağımlılıksız bir web mesajlaşma uygulamasıdır. Kişi sohbetleri, gruplar, kulüpler, herkese açık **One Chat**, sesli/görüntülü aramalar, yapay zekâ asistanı **Sirius** ve mesaj API'si **GRapİ** içerir.

> English: OneM is a dependency-free web messenger (DMs, groups, clubs, a public weekly chat, WebRTC calls) with an AI assistant (Sirius) and a message API (GRapİ). Setup notes are at the bottom of this page.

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

**GRapİ (mesaj API'si)**
- Sitenden ya da kodundan OneM'deki bir kişiye veya kulübe mesaj gönderir
- Gelen mesajlar **BOT** rozetiyle ve ayrı renkli balonla gösterilir; bot sohbetlerine yanıt yazılamaz
- Kulüp mesajları kulübün adıyla gelir
- Anahtar Ayarlar > Guite > GRapİ bölümünden alınır ve yalnızca kaydedilen site adresinden çalışır (ayrıntılar aşağıda)

**Görünüm**
- Koyu / açık tema
- Dört stil: **Classic**, **Aurora**, **İznik**, **Cylnt**
- Kişiye özel mesaj renkleri
- Seçilen stil Firebase'de `users/{uid}.style` alanına kaydedilir ve her cihazda geçerli olur
- İlk girişte sürüm ve yenilikleri anlatan tanıtım ekranı; ilk ekran PNG olarak indirilebilir (Ayarlar > Hakkında ile tekrar açılır)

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
| Barındırma | Vercel (statik) |

Sirius isteği: istemci → Worker (Firebase kimlik belirtecini doğrular) → Groq veya Workers AI → istemci. Groq anahtarı yalnızca Worker'da gizli değişken olarak durur.

GRapİ isteği: site → Worker `/grapi/send` (anahtarı ve site adresini doğrular) → Firestore REST (servis hesabıyla yazar) → alıcının uygulaması.

## Dosyalar

```
index.html         Giriş sayfası (Elegan One)
onem.html          Mesajlaşma uygulaması
workers.js         Sirius ve GRapİ API'si (Cloudflare Worker)
grapi.js           GRapİ istemci kütüphanesi (isteğe bağlı kısayol)
firestore.rules    Firestore güvenlik kuralları
logo/sirius.png    Sirius logosu
README.md
```

---

## GRapİ: mesaj API'si

### Anahtar almak
1. OneM'de **Ayarlar > Guite > GRapİ** bölümünü aç.
2. Bot adını (alıcı bunu görür), **site adresini** (örn. `ornek.com`) ve istersen bağlanacak kulübü seç, **Anahtar al**'a dokun.
3. Anahtar (`grapi-...`) ve hazır kod örneği listede görünür. En fazla 5 anahtar alınabilir.

Anahtar kodun içinde herkese görünür durabilir: yalnızca kaydettiğin site adresinden (ve alt alan adlarından) çalışır. Bir kulübe bağlamak için o kulübün yöneticisi olman gerekir.

### Mesaj göndermek

```js
// Kişiye (e-posta ya da kullanıcı kimliği)
fetch("https://SIRIUS-WORKER-ADRESI/grapi/send", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ key: "grapi-...", to: "kisi@mail.com", text: "Merhaba!" })
}).then(r => r.json()).then(console.log);

// Anahtara bağlı kulübe
//   body: { key: "grapi-...", club: true, text: "Duyuru" }
```

İstersen `grapi.js` ile kısaca:

```html
<script src="grapi.js"></script>
<script>
  GRapI.send({ key: "grapi-...", to: "kisi@mail.com", text: "Merhaba!" });
  GRapI.send({ key: "grapi-...", club: true, text: "Duyuru" });
</script>
```

### Yanıtlar

| Durum | `error` | Anlamı |
| --- | --- | --- |
| 200 | (yok) | `{ ok: true }`, kişi mesajında `delivered` alanı da döner |
| 400 | `bad_json`, `no_text`, `no_target` | Eksik ya da hatalı istek |
| 401 | `invalid_key` | Anahtar geçersiz |
| 403 | `domain_mismatch`, `origin_required`, `no_club`, `club_forbidden` | Site adresi eşleşmiyor ya da kulüp yetkisi yok |
| 404 | `user_not_found`, `no_club` | Alıcı ya da kulüp bulunamadı |
| 429 | `rate_limited` | Çok sık gönderim |
| 502 | `upstream_*` | Firestore tarafında hata |

Metin en fazla 1000 karakterdir.

### Güvenlik notları
- Site adresi doğrulaması tarayıcının gönderdiği `Origin` başlığına dayanır. Bu, anahtarın başka sitelerin tarayıcısından kullanılmasını engeller; sunucudan yapılan, başlığı taklit eden isteklere karşı tam koruma sağlamaz. Bu yüzden gönderim sınırları vardır (anahtar başına dakikada 30, aynı kişiye dakikada 5, kulübe dakikada 20).
- Alıcı botu sohbet ekranındaki **Engelle** düğmesiyle engelleyebilir; engellenen bota mesaj iletilmez.
- GRapİ mesajları alıcıya her zaman **BOT** rozetiyle gelir.

---

## Kurulum

### 1. Firebase
1. Bir Firebase projesi oluştur, **Authentication** ve **Cloud Firestore** özelliklerini aç.
2. `firestore.rules` içeriğini Firebase Konsolu > Firestore Database > **Rules** sekmesine yapıştırıp **Publish** de.
3. Firebase yapılandırmasını `index.html` ve `onem.html` içindeki ilgili bölüme yaz.
4. GRapİ için Firebase Konsolu > Proje ayarları > Hizmet hesapları'ndan bir **servis hesabı anahtarı (JSON)** oluştur (aşağıdaki `FIREBASE_SA` için).

### 2. Cloudflare Worker (Sirius ve GRapİ)
1. `workers.js` dosyasını yeni bir Worker olarak yayınla.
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

> Anahtarları asla koda yazma. `GROQ_API_KEY` ve `FIREBASE_SA` yalnızca Cloudflare'de secret olarak tutulmalıdır. (GRapİ anahtarları `grapi-...` ise herkese açık olabilir.)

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

Sürüm bilgisi `onem.html` içindeki `APP_FULL`, `APP_VER` ve `APP_MODEL` sabitlerinde tutulur.

## Lisans

Elegan'a aittir. Lisans bilgisi belirlendiğinde buraya eklenecektir.
