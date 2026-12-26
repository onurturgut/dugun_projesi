# ShineQR Fiziksel Davetiye Fiyat Standardı

## Amaç

Tedarikçi fiyatlarını müşteriye gösterilecek tutara tutarlı biçimde dönüştürmek ve ShineQR fiziksel davetiye operasyonu için brüt marj oluşturmaktır.

## Fiyat formülü

- Kaynak: üreticinin güncel fiyat listesinde yer alan **100 adet fiyatı**.
- Kaynak birim maliyet = 100 adet fiyatı / 100.
- ShineQR satış birim fiyatı = kaynak birim maliyet × **1,50**.
- Sonuç kuruş hassasiyetinde, iki ondalık basamakla gösterilir.
- Toplam = seçilen adet × ShineQR satış birim fiyatı; adet değiştiğinde arayüzde anlık güncellenir.
- Baskı, kargo veya özel işçilik kaynak fiyatına dahil değilse ürün sayfasında ayrıca belirtilir; maliyet kalemi doğrulanmadan fiyata dahil sayılmaz.

## 22504 doğrulama örneği

| Alan | Değer |
|---|---:|
| Üretici 100 adet fiyatı | 1.728,00 TL |
| Kaynak birim maliyet | 17,28 TL |
| Katsayı | 1,50 |
| ShineQR satış birim fiyatı | **25,92 TL** |
| ShineQR 100 adet toplamı | **2.592,00 TL** |

Kaynak liste tarihi: 5 Haziran 2026. Ürün kodu: 22504. Zarf: Özel. 100 adet ağırlığı: 2,78 kg.

## Güncelleme kuralı

Yeni üretici listesi geldiğinde kaynak fiyat, liste tarihi ve hesaplanan satış fiyatı birlikte güncellenir. Eski siparişlerde sipariş anındaki fiyat anlık görüntüsü korunur.
