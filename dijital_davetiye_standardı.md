# ShineQR Dijital Davetiye Üretim Standardı

## Amaç

Bu belge, ShineQR içinde oluşturulan bütün dijital davetiye temalarının aynı içerik kapsamına, veri yapısına, canlı önizleme davranışına ve kalite seviyesine sahip olmasını sağlar.

Yeni bir dijital davetiye yalnızca sabit bir telefon görseli veya PNG değildir. Tasarımın dekoratif varlıkları görsel dosya olabilir; ancak çift adları, aile bilgileri, tarih, saat, mekân ve diğer davet içeriği gerçek arayüz öğeleri olarak dinamik veriden üretilmelidir.

Kullanıcının açık ve güncel talebi bu standarttan farklıysa kullanıcı talebi önceliklidir. Sapma, teslim raporunda belirtilir.

## Kapsam

Bu standart aşağıdaki çalışmalarda uygulanır:

- Yeni bir dijital davetiye temasının hazırlanması
- Fiziksel davetiye referansından dijital davetiye türetilmesi
- Ürün detay sayfasındaki canlı kişiselleştirme alanı
- Müşteri veya organizasyon panelindeki davetiye düzenleyicisi
- Telefon önizlemesi, yayınlanan davetiye ve paylaşım görünümü
- Mevcut bir temanın responsive veya içerik revizyonu

Fiziksel davetiyeden tam ürün koleksiyonu oluşturuluyorsa bu belgeye ek olarak kökteki `ürün_oluşturma.md` uygulanır.

## Temel ilkeler

1. Dijital davetiye dinamik bir arayüzdür; tek parça PNG final ürün olarak kullanılmaz.
2. Tema değişse bile içerik modeli ve temel kullanıcı işlevleri korunur.
3. Tasarım, kaynak davetiyenin renk, tipografi, motif, monogram ve kompozisyon dilini korur.
4. Dinamik yazılar arka plan görselinin içine gömülmez.
5. Formdaki her desteklenen alanın canlı önizlemede karşılığı bulunur.
6. Boş bırakılan isteğe bağlı bölümler davetiyede gösterilmez; boş başlık veya yer tutucu yayınlanmaz.
7. Uzun Türkçe adlar, mekânlar ve metinler 320 px genişlikte taşmadan çalışır.
8. Fiyat, paket hakkı, kampanya, hukuki ifade veya üretim vaadi kullanıcı tarafından sağlanmadıkça eklenmez.
9. Tenant, sahiplik, yayınlama ve erişim kontrolleri yalnızca istemciye bırakılmaz; sunucuda uygulanır.

## Tasarım kimliği

Her tema geliştirilmeden önce aşağıdaki kimlik çıkarılır:

- Tema ve koleksiyon adı
- Ana, yardımcı ve nötr renkler
- Başlık, gövde ve vurgu yazı karakterleri
- Monogram, arma veya ayırt edici sembol
- Damask, botanik, geometrik, şerit veya çerçeve motifleri
- Kâğıt, folyo, kabartma ve yüzey hissi
- Dikey kompozisyon, güvenli alan ve boşluk düzeni
- Genel karakter: klasik, romantik, modern, botanik, minimal veya editorial

Yeni tema, referansta olmayan dekoratif bir dili keyfî olarak eklemez. ShineQR markası çiftin monogramıyla rekabet etmez.

## Standart içerik modeli

Uygulamadaki sürümlenmiş alan adlarının kaynağı `DigitalInvitationContent` modelidir. Yeni temalar mevcut modeli tüketir; yalnızca görsel ihtiyaç nedeniyle aynı anlamı taşıyan ikinci bir alan oluşturmaz.

### Zorunlu temel alanlar

| Alan | Veri anahtarı | Form etiketi | Kullanım |
| --- | --- | --- | --- |
| Gelin adı | `bride_name` | Gelin adı | Kapak, monogram ve alt bilgi |
| Damat adı | `groom_name` | Damat adı | Kapak, monogram ve alt bilgi |
| Davet türü | `event_type` | Davet türü | Düğün, nikâh, nişan veya ilgili etkinlik |
| Tarih | `event_date` | Tarih | ISO `YYYY-MM-DD` olarak saklanır |
| Saat | `event_time` | Saat | 24 saatlik `HH:mm` olarak saklanır |
| Davet metni | `message` | Davet metni | Kapaktaki kısa davet mesajı |
| Mekân adı | `venue` | Mekân adı | Kapak ve mekân bölümü |

### İsteğe bağlı çift ve aile alanları

| Alan | Veri anahtarı | Davetiyedeki davranış |
| --- | --- | --- |
| Gelin ailesi | `bride_family` | Doluysa aileler bölümünde gösterilir |
| Damat ailesi | `groom_family` | Doluysa aileler bölümünde gösterilir |
| Mekân adresi | `venue_address` | Doluysa mekân kartında gösterilir |
| Yol tarifi bağlantısı | `map_url` | Geçerli bağlantı varsa Yol Tarifi eylemi açılır |

### İkinci etkinlik alanları

Nikâh ve düğün gibi iki etkinlik bulunan davetiyelerde şu alanlar kullanılır:

- `ceremony_title`
- `ceremony_date`
- `ceremony_time`
- `ceremony_venue`
- `ceremony_address`
- `ceremony_map_url`

İkinci etkinliğin tarihi yoksa ikinci etkinlik kartı gösterilmez.

### Zengin içerik alanları

- Program: `timeline`
- Menü: `menu`
- Hikâye başlığı ve metni: `story_title`, `story_text`
- Kıyafet kodu: `dress_code_title`, `dress_code_note`
- Özel not: `special_note`
- Galeri: `gallery_images`
- WhatsApp LCV: `whatsapp_number`
- Müzik bağlantısı: `music_url`
- Yükleniyor mesajı: `loading_message`
- Yükleniyor stili: `loading_style`
- Animasyon yoğunluğu: `animation_intensity`

### Görünürlük seçenekleri

- `show_countdown`
- `show_families`
- `show_gallery`
- `show_story`

Bir görünürlük seçeneği açık olsa bile ilgili içerik boşsa bölüm oluşturulmaz.

## Standart davetiye akışı

Tema desteklediği dolu içerikleri aşağıdaki sırayla sunar:

1. Açılış veya kapak
2. Çift adları ve monogram
3. Davet metni
4. Tarih, saat ve ana mekân özeti
5. Takvime Ekle eylemi
6. Geri sayım
7. Aileler
8. Ana mekân ve varsa ikinci etkinlik
9. Günün programı
10. Menü
11. Hikâyemiz
12. Kıyafet kodu
13. Galeri
14. Özel not
15. LCV ve müzik
16. Çift adları, tarih ve ShineQR imzasını içeren alt bilgi

Tema, bütün bölümleri görsel olarak desteklemelidir. Ancak kullanıcı içeriği boş bıraktığında akış boşluk bırakmadan yeniden düzenlenir.

## Kapak ekranı standardı

Telefon ilk açıldığında aşağıdaki bilgiler anlaşılır olmalıdır:

- Çift adları
- Davet türü veya kısa davet metni
- Tarih
- Saat
- Mekân adı
- Takvime Ekle eylemi

İlk ekranda en fazla üç galeri görseli ön izleme amacıyla kullanılabilir. Galeri, çift adları ve etkinlik bilgisinden daha baskın olamaz.

Uzun adlarda gelin ve damat adları ayrı metin öğeleri olarak sarılır. Dekoratif çizgi, arma veya motif yazının okunabilirliğini bozamaz; gerektiğinde metin arkasında temaya uygun lokal bir maske kullanılır.

## Form standardı

### Çift bilgileri bölümü

Standart form en az şu alanları içerir:

1. Gelin adı
2. Damat adı
3. Gelin ailesi
4. Damat ailesi
5. Davet türü
6. Tarih
7. Saat
8. Mekân adı
9. Mekân adresi
10. Yol tarifi bağlantısı
11. Davet metni

İsimler tek bir birleşik alanda toplanmaz. Monogram, ayrı ad alanlarından deterministik olarak üretilir.

### Form kullanılabilirliği

- Etiketler alanın üzerinde ve her zaman görünürdür.
- Placeholder tek başına etiket yerine kullanılmaz.
- Tarih, saat, URL ve telefon için doğru HTML giriş türü kullanılır.
- İsteğe bağlı alanlar açıkça belirtilir.
- Alanlar tek sütunda okunabilir; geniş ekranda ilişkili kısa alanlar iki sütun olabilir.
- 720 px altında bütün alanlar tek sütuna iner.
- Odak durumu görünür ve klavyeyle erişilebilir olur.
- Hata mesajı ilgili alanın yanında açıklayıcı biçimde gösterilir.
- Form değeri değiştiğinde canlı önizleme yeniden yükleme olmadan güncellenir.

### Form ve önizleme eşleşmesi

Her yeni alan için aşağıdakilerin tamamı sağlanır:

1. Veri modelinde tanımlı alan
2. Kontrollü form girdisi
3. Canlı önizleme karşılığı
4. Boş değer davranışı
5. Uzun değer ve taşma testi
6. Kaydetme, taslak ve yayınlama akışındaki sunucu doğrulaması

Yalnızca formda görünen veya yalnızca temada kullanılan sahipsiz alan bırakılmaz.

## İşlev standardı

### Takvime Ekle

- Tarih ve saatten deterministik bağlantı üretilir.
- Etkinlik adı çift adları ve davet türünü içerir.
- Açıklama davet metnini, konum mekân adı ve adresini kullanır.
- Tarih yoksa eylem gösterilmez.

### Yol Tarifi

- Yalnızca doğrulanmış `http` veya `https` bağlantısı kullanılır.
- Bağlantı yeni sekmede güvenli `rel` değerleriyle açılır.
- Bağlantı boşsa Yol Tarifi butonu gösterilmez.

### LCV

- Telefon numarası kullanıcı veya organizasyon verisinden gelir; örnek numara üretim verisi olarak kullanılmaz.
- Olumlu ve olumsuz katılım mesajları çift adları ve davet türünden üretilir.
- Telefon numarası yoksa LCV alanı gösterilmez.

### Galeri

- Yalnızca ilgili düğün veya organizasyona ait görseller kullanılabilir.
- Mevcut uygulama sınırı olan en fazla 20 görsel korunur.
- Görseller açıklayıcı alternatif metin taşır.
- Kapakta kullanılan görseller kırpılsa bile ana konu kaybolmaz.

### Geri sayım

- Europe Istanbul saat dilimi esas alınır.
- Geçmiş etkinlikte negatif değer gösterilmez.
- Reduced motion tercihinde gereksiz animasyon kullanılmaz.

## Görsel varlık standardı

Tema varlıkları aşağıdaki yapıda tutulur:

```text
public/digital-invitation/<tema-slug>/
  invitation-background.png
  decorative-*.png
  gallery-placeholder-*.jpg
```

`invitation-background.png` temiz dekoratif zemindir. Üzerinde çift adı, tarih, saat, mekân veya davet metni bulunmaz.

Kaynak konsept görselleri `public/design-concepts/<koleksiyon-slug>-vN/` altında korunur. Kaynak konsept, çalışan temanın yerine kullanılmaz.

Yeni revizyon önceki onaylı görselin üzerine yazılmaz; `-v2`, `-v3` gibi yeni sürüm veya açıkça sürümlenmiş dosya oluşturulur.

## Kod ve tema mimarisi

Her tema aşağıdaki sorumlulukları ayırır:

- İçerik tipi ve varsayılanlar: `src/lib/digital-invitation.ts`
- Tema seçimi: `src/components/invitation/InvitationRenderer.tsx`
- Tema bileşeni: `src/components/invitation/<TemaAdı>Invitation.tsx`
- Tema stilleri: tema bileşenine ait CSS Module
- Ürün canlı düzenleyicisi: ürün detayındaki dijital davetiye deneyimi
- Sunucu doğrulaması ve yayınlama: ilgili sunucu işleyicileri

Tema bileşeni içerik nesnesini prop olarak alır. Üretim verisini bileşen içine sabit yazmaz. Tema seçimi bilinmeyen bir `theme_id` değerinde güvenli bir varsayılana düşer veya doğrulama hatası üretir.

Yeni `theme_id` eklenirken aşağıdaki yüzeyler birlikte güncellenir:

1. İçerik tipi
2. Tema kataloğu
3. Davetiye renderer eşlemesi
4. Sunucu şeması veya enum doğrulaması
5. Kalıcı model tipi
6. Varsayılan içerik veya migration davranışı
7. Testler

## Responsive ve erişilebilirlik standardı

### Zorunlu genişlikler

Her tema en az şu viewport genişliklerinde kontrol edilir:

- 320 px
- 390 px
- 430 px
- 768 px
- 1024 px
- 1440 px

### Kabul kuralları

- Belge yatay yönde taşmaz.
- Metin `scrollWidth > clientWidth` oluşturmaz.
- Uzun çift adları kontrollü biçimde satır kırar.
- Uzun mekân adı ikon veya başka metinle çakışmaz.
- Sabit veya yapışkan kontroller davetiye eylemlerini kapatmaz.
- Dokunma hedefleri en az 40 × 40 px olur.
- Başlık sırası anlamlıdır ve form alanlarının erişilebilir adları bulunur.
- Dekoratif görseller boş alternatif metin, içerik görselleri açıklayıcı alternatif metin kullanır.
- Renk kontrastı metin ve temel eylemlerde WCAG AA hedefini karşılar.
- `prefers-reduced-motion` tercihinde hareket azaltılır.

## Metin ve veri sınırları

QA sırasında yalnızca kısa örnekler kullanılmaz. En az aşağıdaki stres durumları denenir:

- 25 karakter veya daha uzun gelin adı
- 25 karakter veya daha uzun damat adı
- 50 karakter veya daha uzun mekân adı
- İki satırı aşan davet metni
- Uzun aile adları
- Adres ve URL alanları
- Türkçe karakterler: `Ç, Ğ, İ, Ö, Ş, Ü, ı`
- Boş isteğe bağlı alanlar
- Geçmiş ve gelecek tarihler

Metin kesmek için yalnızca `overflow: hidden` kullanılmaz. Öncelik sırası; uygun genişlik, satır kırma, dengeli tipografi ve içerik alanının büyümesidir.

## Playwright kalite kontrolü

Yeni veya değiştirilen her tema için Playwright kontrolü yapılır.

### Zorunlu senaryolar

1. Ürün sayfasını açma
2. Çerez panelini güvenli biçimde kapatma
3. Canlı önizlemenin görünür olduğunu doğrulama
4. Gelin ve damat adlarını değiştirme
5. Aile, davet türü, tarih, saat, mekân, adres ve davet metnini değiştirme
6. Form değerlerinin önizlemeye yansıdığını doğrulama
7. Yol Tarifi ve Takvime Ekle bağlantılarını doğrulama
8. Uzun içerik stres testi
9. Yatay taşma taraması
10. Tarayıcı `pageerror` ve `console.error` kontrolü
11. Masaüstü, mobil ve uzun içerik ekran görüntüsü alma

### Ekran görüntüsü çıktıları

```text
output/design-qa/<tema-slug>/
  1440-page.png
  1440-editor.png
  430-page.png
  390-page.png
  390-phone-long-copy.png
  320-page.png
```

Ekran görüntüsü alınması tek başına yeterli değildir; görüntüler açılıp yazı çakışması, kırpılma, okunabilirlik ve görsel hiyerarşi açısından incelenir.

## Teknik doğrulama

Değişikliğin kapsamına göre en az aşağıdakiler çalıştırılır:

```text
yarn typecheck
yarn eslint <değiştirilen-kaynak-dosyalar>
yarn test tests/design.test.ts
yarn playwright test <tema-qa-testi> --project=desktop --workers=1
```

Playwright mevcut yerel sunucuya bağlanacaksa `PLAYWRIGHT_BASE_URL` açıkça belirtilir. Aynı proje klasöründe ikinci bir Next.js geliştirme sunucusu zorla başlatılmaz.

## Güvenlik ve yayınlama

- Taslak ve yayınlanan içerik ayrı tutulur.
- Yayınlanan davetiye mevcut onaylı snapshot üzerinden çalışır.
- Mevcut satış veya organizasyon güncel katalogdan sessizce yeniden hesaplanmaz.
- Galeri sahipliği, organizasyon erişimi ve tenant sınırı sunucuda doğrulanır.
- URL alanları güvenli protokollerle sınırlandırılır.
- İstemciden gelen tema veya içerik verisine doğrudan güvenilmez.
- Kullanıcının açık onayı olmadan deploy, merge veya production veri değişikliği yapılmaz.

## Tamamlanma kriterleri

Bir dijital davetiye teması ancak aşağıdakilerin tamamı sağlandığında hazır kabul edilir:

- Tema mevcut içerik modelini eksiksiz tüketiyor.
- Zorunlu temel alanlar ilk ekranda anlaşılır.
- Desteklenen bütün form alanları canlı önizlemeye bağlı.
- Boş isteğe bağlı bölümler temiz biçimde gizleniyor.
- Dekoratif arka plan dinamik metin içermiyor.
- 320, 390, 430 ve 1440 px kontrollerinde beklenmeyen taşma yok.
- Uzun içerik testi geçiyor.
- Tarayıcı çalışma zamanı hatası yok.
- Takvime Ekle, Yol Tarifi ve varsa LCV bağlantıları doğru üretiliyor.
- TypeScript, ilgili lint, tasarım ve Playwright testleri geçiyor.
- Son ekran görüntüleri insan gözüyle incelenmiş.
- Önceki onaylı tema veya görsel silinmemiş ya da üzerine yazılmamış.

## Teslim raporu

Her dijital davetiye çalışmasının sonunda şu alanlar raporlanır:

- `status`: complete, needs-review veya blocked
- `scope`: incelenen veya değiştirilen dosyalar ve davranışlar
- `findings`: önem sırasına göre bulgular
- `verification`: komutlar, testler, viewport ölçüleri ve sonuçları
- `risks`: kalan sorunlar, varsayımlar ve doğrulanmamış üretim noktaları
- `recommendation`: approve, revise veya reject
- `handoff`: sonraki sorumlu ve somut sonraki işlem

## Referans uygulamalar

- Tam içerikli modüler davetiye davranışı için Bluebell teması
- Klasik fiziksel referansın dinamik canlı davetiyeye dönüşümü için Altın Damask teması
- Tam koleksiyon üretim kapsamı için `ürün_oluşturma.md`

Referans uygulamalar kopyalanacak görsel şablon değil, kapsam ve davranış seviyesini gösteren örneklerdir. Her yeni tema kendi kaynak davetiyesinin özgün tasarım kimliğini korur.
