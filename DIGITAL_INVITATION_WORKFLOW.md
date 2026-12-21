# Fiziksel üründen sürümlü dijital davetiye

Polen Sade 22506, 22591 ve 22600 eşleşmeleri mevcut fiziksel referanslarla doğrulanmıştır. 22600 yeni önizlemede Kraft Mühür v2 kullanır. Daha önce `kraft-muhur-v1` anahtarıyla yayınlanmış davetiye v1 kaydını okumaya devam eder.

## Yeni ürün dosyaları

Örnek olarak katalogda bulunan bir `polen-sade/<ürün-kodu>` için şu dosyaları hazırlayın.

- `public/digital-invitation/<tema>-v1/physical-reference.jpg` fiziksel kaynağı arşivler.
- Aynı klasörde isteğe bağlı `paper.webp`, `envelope.webp`, `motif-top.png`, `motif-bottom.png` ve `share.jpg` bulunur. Lisansl? ?zel font i?in `display.woff2` veya `body.woff2` eklenebilir. Dekoratif dosyalarda çift adı, tarih ve mekân gömülü olmamalıdır.
- `manifest.json` çalışılacak yerel tema kaydıdır. Şema `src/components/invitation/engine/themes.ts` içindeki `invitationThemeManifest` tanımıdır. Mevcut İnce Botanik, Pembe Suluboya ve Kraft Mühür girişleri örnektir. `physicalCode`, `collection`, `id`, `version`, renkler, kompozisyon, açılış ve `design` seçeneklerini hazırlayın. Temanın dekoratif kırpımı yoksa `decor` boş nesne olabilir.
- `design` içinde font aileleri, isim boyutu, kâğıt ve zarf dokuları, üst ve alt motif, monogram düzeni, bölüm hizalaması, scroll efekti, kapanış ve paylaşım görseli seçilebilir. Yeni kompozisyon ailesi gerekiyorsa şema ve ortak CSS düzeni birlikte genişletilir. Motor ortak React bileşenini kullanır.
- Yeni sürüm için yeni varlık klasörü ve yeni manifest kaydı oluşturun. Önceki onaylı sürümün kaydını ve varlıklarını koruyun.

Kraft Mühür v2 mevcut bir dosya seti örneğidir.

```text
public/digital-invitation/kraft-muhur-v1/physical-reference.jpg
public/digital-invitation/kraft-muhur-v2/botanical-engraving.webp
public/digital-invitation/kraft-muhur-v2/embossed-kraft.webp
src/components/invitation/engine/themes.ts  # kraft-muhur, version 2
```

## Yerel taslak ve onay

Yeni tasarımların üretim promptu [production-v1.md](prompts/digital-invitation/production-v1.md) dosyasıdır. Yeni taslak JSON'u promptun tam metnini ve sürümünü `productionPrompt` alanında saklar. Mevcut taslaklar kendi dosyalarını korur. Tek bir ürün için güncel promptu ve envanterdeki referans listesini dosya yazmadan almak için `--print-prompt` kullanın.

Üretim ajanına bu promptu ürün fotoğraflarıyla birlikte verin. Önce görsel panolar ve açılış storyboard'u incelenir. Kullanıcının görsel onayından sonra tema, mevcut davetiye motorunda uygulanır ve tarayıcıda doğrulanır. `--approve` tamamlanan manifestin yerel onay kaydını üretir.

```powershell
node node_modules/tsx/dist/cli.mjs scripts/prepare-digital-invitation-drafts.ts --collection eko-polen --code 40303 --print-prompt
node node_modules/tsx/dist/cli.mjs scripts/prepare-digital-invitation-drafts.ts --dry-run
node node_modules/tsx/dist/cli.mjs scripts/prepare-digital-invitation-drafts.ts --collection polen-sade --code 22600
node node_modules/tsx/dist/cli.mjs scripts/prepare-digital-invitation-drafts.ts --collection polen-sade --code 22600 --approve ./manifest.json --dry-run
```

Araç kayıt başına JSON ilerleme satırı üretir. Çıktı klasörü `.physical-invitation-work/digital-drafts/` dizinidir. Aynı komut mevcut taslakları atlar ve önceki başarısız kayıtları yeniden dener. Tek bir kaydı yeniden denemek için koleksiyon ve kod filtresi kullanın. `--approve` incelenen manifesti ve varlık yollarını doğrular. Onay kaydı dry-run kaldırıldığında oluşturulur. İnceleme sonrası onay kaydının tamamını `src/components/invitation/engine/approved-themes.ts` dosyas?ndaki diziye ekleyin. Mevcut bir SKU için aktif onay kaydını değiştirirken eski manifesti katalogda sürümlü olarak saklayın.

## Kabul

Yerel ürün sayfasından canlı önizleme ve editöre ilerleyin. Fiziksel kaynağa göre motif, doku ve tipografiyi insan gözüyle kontrol edin. Playwright ekran görüntülerinde 320, 390, 430, 768, 1024 ve 1440 px ölçülerini, Türkçe uzun adları, açılışı, altbilgiyi ve düzenleme davranışını inceleyin. Yerel API testiyle taslak sürümü güncellerken mevcut yayın anahtarının sabit kaldığını doğrulayın.
