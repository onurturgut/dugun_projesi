# Dijital Davetiye Oluşturma Rehberi

Bu rehber ShineQR projesine yeni bir dijital davetiye teması eklemek, önizlemek ve mağazada yayınlamak için kullanılır.

## 1. Tema kimliğini belirleyin

- Benzersiz, küçük harfli ve tireli bir kimlik seçin: `zarif-lale-v1`.
- Kullanıcıya gösterilecek adı belirleyin: `Zarif Lale`.
- Tema kimliğini daha sonra değiştirmeyin; kayıtlı davetiyeler bu kimliği kullanır.

## 2. Görselleri yerleştirin

Tema dosyalarını aşağıdaki dizinde tutun:

```text
public/
  digital-invitation/
    zarif-lale/
      background.webp
      hero.webp
      gallery-1.webp
      gallery-2.webp
      gallery-3.webp
```

Öneriler:

- WebP veya optimize edilmiş JPEG kullanın.
- Mobil ana görselleri mümkünse 1080 px genişlikte hazırlayın.
- Dosya adlarında Türkçe karakter ve boşluk kullanmayın.
- Görsellerde kişisel veri, gerçek telefon numarası veya gerçek adres bırakmayın.

## 3. Davetiye bileşenini oluşturun

`src/components/invitation/` altında tema bileşenini ve CSS Module dosyasını oluşturun:

```text
ZarifLaleInvitation.tsx
ZarifLaleInvitation.module.css
```

Bileşen şu içerikleri `DigitalInvitationContent` üzerinden okumalıdır:

- Gelin ve damat adı
- Aile adları
- Etkinlik türü
- Tarih ve saat
- Mekân ve adres
- Harita bağlantısı
- Davet metni
- Galeri görselleri

Mobil görünüm birincil tasarım olmalıdır. Metin kontrastı, dokunma alanları ve klavye odağı korunmalıdır.

## 4. Temayı kaydedin

`src/lib/digital-invitation.ts` içindeki tema listesine yeni temayı ekleyin. Ardından `src/components/invitation/InvitationRenderer.tsx` içinde tema kimliğini yeni bileşene yönlendirin.

Yeni tema için:

- `theme_id`
- Görünen ad
- Küçük önizleme görseli
- Açıklama
- Desteklenen özellikler

tanımlanmalıdır.

## 5. Ürün koleksiyonuna bağlayın

`src/lib/product-collections.ts` içinde ilgili koleksiyonun dijital davetiye görselini tanımlayın. Mağaza kartı, ürün detayı ve canlı önizleme aynı koleksiyon kimliğini kullanmalıdır.

## 6. Canlı kişiselleştirmeyi kontrol edin

Ürün detayındaki canlı formda aşağıdakileri deneyin:

1. Gelin ve damat adlarını değiştirin.
2. Tarih, saat ve mekânı değiştirin.
3. Uzun bir davet metni girin.
4. Harita bağlantısını boş ve dolu durumlarda kontrol edin.
5. Masaüstü ve mobil önizlemeyi karşılaştırın.

## 7. Yayınlama

Mevcut ürünler şu anda arşivlidir. Ziyaretçiye açık katalog `publicCatalogs` üzerinden çalışır. Yeni tema yayınlanacağı zaman `src/lib/product-collections.ts` içindeki `publicCatalogs` üretim mantığı güncellenerek yalnızca yayınlanacak koleksiyonlar aktif edilmelidir.

## 8. Doğrulama

```powershell
yarn prettier --check src
yarn tsc --noEmit
yarn eslint src
```

Son olarak şu ekranları kontrol edin:

- Dijital Davetiye kategori sayfası
- Ürün detay sayfası
- Canlı kişiselleştirme
- Mobil görünüm
- Favoriler
- Sepet ve ödeme akışı
