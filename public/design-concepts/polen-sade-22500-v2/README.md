# Polen Sade 22 500 — ShineQR Koleksiyonu V2

## Kaynak ve amaç

Bu klasör, Polen Sade koleksiyonundaki `22 500` kodlu fiziksel davetiye referansından türetilen ShineQR ürün konseptlerinin ikinci revizyonudur. Kök dizindeki `ürün_oluşturma.md` ve `dijital_davetiye_standardı.md` esas alınmıştır.

Kaynak dosyadaki örnek metinler talimat olarak değerlendirilmemiş; yalnızca tasarım kimliği ve fiziksel davetiye görünümü referans alınmıştır.

## Tasarım kimliği

- Sıcak grej ve kırık beyaz bölünmüş zemin
- Turuncu çiçek, beyaz papatya ve mavi-gri lavanta dokunuşları
- Bronz mum mühür ve `S | Y` monogramı
- Üç ince bronz yatay çizgi
- Yüksek kontrastlı klasik serif başlıklar

## Tutarlı örnek içerik

- Çift: Saliha & Yunus
- Tarih: 13 Mart 2027
- Saat: 20:00
- Mekân: Kır Bahçesi

Bu bilgiler yalnızca konsept bütünlüğü için kullanılan örnek içeriktir.

## V2 revizyonları

- Yatay QR kartına, dikey QR kartına ve karşılama tabelasına şu metin eklendi: “Düğünde çektiğiniz fotoğrafları QR kodu okutarak gönderebilirsiniz.”
- Koleksiyon sunumuna kaynak fiziksel davetiye eklendi.
- Kullanıcının açık talebi doğrultusunda sunumda `Ürün Kodu: 22 500` etiketi gösterildi.
- Önceki `polen-sade-22500-v1` klasörü değiştirilmeden korundu.

## Standarttan açık sapma

`ürün_oluşturma.md` normalde tedarikçi ürün kodunun son müşteri görsellerinde gösterilmemesini ister. Bu V2 sunumunda ürün kodu, kullanıcının açık ve güncel talebi nedeniyle bilinçli olarak gösterilmiştir.

## Dosyalar

1. `qr-horizontal-9x16-concept.png` — yatay QR masa kartı
2. `qr-vertical-10x16-concept.png` — dikey QR masa kartı
3. `welcome-board-50x70-concept.png` — 50 × 70 karşılama tabelası
4. `digital-invitation-screen-concept.png` — dijital davetiye ekranı
5. `loading-screen-concept.png` — yükleniyor ekranı
6. `wedding-upload-screen-concept.png` — fotoğraf/video yükleme ekranı
7. `collection-presentation-concept.png` — fiziksel davetiye ve ürün kodunu da içeren koleksiyon sunumu

## Üretim durumu

Bu dosyalar görsel konsepttir; doğrudan baskı veya üretim dosyası değildir.

- QR desenleri yer tutucudur; çalışan üretim QR kodu olarak kullanılmamalıdır.
- Gerçek QR kodları hedef URL'den deterministik üretilmeli ve telefonla taranmalıdır.
- Dijital ekranlardaki kişisel bilgiler uygulamada dinamik veri alanları olmalıdır.
- Baskı öncesinde ölçü, 300 DPI, CMYK, taşma, güvenli alan, font lisansı, kesim ve katlama çizgileri doğrulanmalıdır.
- Kaynak tasarımın ve fontların dijital/ticari kullanım hakları üretimden önce doğrulanmalıdır.

## Üretim yöntemi

V2 görsel revizyonları OpenAI yerleşik ImageGen ile yapıldı. QR yüzeylerinde hassas metin yerelleştirme; koleksiyon sunumunda fiziksel davetiye ve ürün kodu için referanslı kompozitleme yöntemi kullanıldı.
