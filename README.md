# Elegan OneM

**v1.56.8 "Shamak"**

Kaynak kod: https://github.com/kayapinardurmusalishorts-byte/Elegan-One

OneM, [Elegan](https://elegan-one.vercel.app) tarafından geliştirilen, tek dosyalı ve bağımlılıksız bir web mesajlaşma uygulamasıdır. Kişi sohbetleri, gruplar, kulüpler, herkese açık **One Chat**, sesli/görüntülü aramalar ve yapay zekâ asistanı **Sirius** içerir.

> English: OneM is a single-file, dependency-free web messenger (DMs, groups, clubs, a public weekly chat, WebRTC calls) with a built-in AI assistant called Sirius. Setup notes are at the bottom of this page.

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
| İstemci | Tek dosya: `onem.html` (HTML + CSS + JavaScript, derleme yok) |
| Kimlik doğrulama | Firebase Authentication |
| Veritabanı | Cloud Firestore (`firestore.rules` ile korunur) |
| Aramalar | WebRTC, sinyalleşme Firestore'da |
| Yapay zekâ köprüsü | Cloudflare Worker (`workers.js`) |
| Sohbet modeli | Groq (varsayılan: `openai/gpt-oss-20b`) |
| Görsel üretimi | Cloudflare Workers AI (`@cf/black-forest-labs/flux-1-schnell`) |
| Barındırma | Vercel (statik) |

Sirius isteği şu yolu izler: istemci → Worker (Firebase kimlik belirtecini doğrular) → Groq veya Workers AI → istemci. Groq anahtarı yalnızca Worker'da gizli değişken olarak durur, istemciye hiç inmez.

## Dosyalar

```
onem.html          Uygulamanın tamamı
workers.js         Sirius API (Cloudflare Worker)
firestore.rules    Firestore güvenlik kuralları
logo/sirius.png    Sirius logosu
README.md
```

---

## Kurulum

### 1. Firebase
1. Bir Firebase projesi oluştur, **Authentication** ve **Cloud Firestore** özelliklerini aç.
2. `firestore.rules` içeriğini Firebase Konsolu > Firestore Database > **Rules** sekmesine yapıştırıp **Publish** de.
3. Firebase yapılandırmasını `onem.html` içindeki ilgili bölüme yaz.

### 2. Sirius için Cloudflare Worker
1. `workers.js` dosyasını yeni bir Worker olarak yayınla.
2. Worker > Settings > **Bindings** bölümünde **Workers AI** bağlantısı ekle, adı `AI` olsun (çizimler için gerekli).
3. Değişkenleri ayarla:

| Ad | Tür | Açıklama |
| --- | --- | --- |
| `GROQ_API_KEY` | **Secret** | Groq API anahtarı (zorunlu) |
| `FIREBASE_PROJECT_ID` | Değişken | Varsayılan: `elegan-one` |
| `MODEL` | Değişken | İsteğe bağlı, varsayılan `openai/gpt-oss-20b` |
| `IMAGE_MODEL` | Değişken | İsteğe bağlı, varsayılan FLUX.1 schnell |
| `APP_NAME` | Değişken | İsteğe bağlı, varsayılan `OneM` |
| `ALLOWED_ORIGINS` | Değişken | İzin verilen kaynaklar, virgülle ayrılır (varsayılan `*`; canlıda kendi alan adınla sınırla) |

4. Worker adresini `onem.html` içindeki `SIRIUS_URL` sabitine yaz.

> Anahtarları asla koda yazma; `GROQ_API_KEY` yalnızca Cloudflare'de secret olarak tutulmalıdır.

### 3. Yayınlama
`onem.html` ve `logo/` klasörünü herhangi bir statik barındırmaya (Vercel, Netlify, GitHub Pages) yükle. Yerelde denemek için dosyayı bir statik sunucudan aç:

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
