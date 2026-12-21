# Ürün Oluşturma ve Yayınlama Rehberi

Bu rehber ShineQR mağazasına yeni bir ürün veya koleksiyon eklemek için kullanılır.

## Arşiv durumu

Mevcut ürünler silinmemiştir. `src/lib/product-collections.ts` içindeki `catalogs` ve `archivedCatalogs` verileri arşiv kayıtlarını korur.

Ziyaretçiye açık sayfalar `publicCatalogs` kullanır. Şu anda bu katalogların ürün listeleri boş olduğu için eski ürünler:

- Ürün listelerinde görünmez.
- Arama ve kategori sonuçlarında görünmez.
- Doğrudan ürün detay bağlantısından açılamaz.
- Deneyim sayfalarında gösterilmez.

## 1. Ürün kategorisini seçin

Desteklenen kategoriler:

- `qr-wedding-paketleri`
- `wedding-ekranlari`
- `dijital-davetiyeler`
- `loading-ekranlari`
- `qr-kod-tasarimlari`
- `fiziksel-davetiyeler`
- `paketler`

## 2. Koleksiyon tanımını ekleyin

`src/lib/product-collections.ts` içindeki koleksiyon listesine aşağıdaki bilgileri ekleyin:

- Benzersiz `id`
- Ürün adı
- Stil
- Açıklama
- Vurgu rengi
- Kullanılacak ürün görselleri

Örnek:

```ts
{
  id: "zarif-lale-v1",
  name: "Zarif Lale",
  style: "Romantik",
  description: "Yumuşak tonlar ve zarif çiçek detayları.",
  accent: "#9d793d",
  wedding: "wedding-screen.webp",
  qr: "qr-horizontal.webp",
  physical: "physical-invitation.webp",
  presentation: "collection-presentation.webp",
}
```

## 3. Görselleri ekleyin

```text
public/design-concepts/zarif-lale-v1/
  wedding-screen.webp
  digital-invitation-screen-concept.webp
  loading-screen.webp
  qr-horizontal.webp
  qr-vertical.webp
  welcome-board.webp
  physical-invitation.webp
  collection-presentation.webp
```

Her ürün yüzeyi için gerçek ürünü gösteren ayrı görsel kullanılmalıdır. Sunum görseli fiziksel davetiye fotoğrafı yerine kullanılmamalıdır.

## 4. Ürün açıklamasını hazırlayın

Açıklama:

- Ürünün görsel özelliklerini anlatmalı.
- Kullanım senaryosunu açıklamalı.
- Teknik olmayan kullanıcıların anlayacağı dilde olmalı.
- Başka markaların metinlerini kopyalamamalıdır.

## 5. Fiyatı tanımlayın

Fiyatlar kuruş cinsinden merkezi sabit veya ürün kaydı olarak tutulmalıdır.

```ts
250_000; // 2.500 TL
1_008; // 10,08 TL
```

Fiziksel davetiyelerde:

- Birim fiyat
- Seçilen adet
- KDV
- Hesaplanan toplam

aynı fiyat kaynağından üretilmelidir.

## 6. Ürünü yayınlayın

Yeni ürün önce `catalogs` içinde oluşturulur. Kalite kontrolü tamamlandıktan sonra `publicCatalogs` içine yalnızca yayınlanacak ürün eklenir.

Arşivdeki bütün ürünleri yanlışlıkla açmayın. Yayınlama filtresi koleksiyon kimliği üzerinden açıkça yapılmalıdır.

Önerilen yapı:

```ts
const publishedCollectionIds = new Set(["zarif-lale-v1"]);
```

Ardından `publicCatalogs` oluşturulurken yalnızca bu kimliklere sahip ürünler filtrelenir.

## 7. Kontrol listesi

- Ürün kartı doğru görseli kullanıyor.
- Ürün detayında doğru yüzey gösteriliyor.
- Mobil görseller taşmıyor.
- Zoom yalnızca desteklenen görselde çalışıyor.
- Fiyat ve toplam hesaplaması doğru.
- Form alanları sunucu modeline kaydediliyor.
- Sepet snapshot verisi doğru.
- Doğrudan URL yalnızca yayınlanan ürünlerde açılıyor.
- Arşiv ürünleri sitede görünmüyor.

## 8. Teknik doğrulama

```powershell
yarn prettier --check src
yarn tsc --noEmit
yarn eslint src
```

Yüksek riskli fiyat, sepet veya ödeme değişikliklerinde ilgili testleri de çalıştırın.
