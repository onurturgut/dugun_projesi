# P4–P5 — Staging ve Kontrollü Canlıya Alma Kapıları

## Mevcut durum

Yerel production build, HTTP smoke, güvenlik başlıkları, request-id,
liveness ve MongoDB readiness kontrolleri tamamlandı. Bu belge staging veya
production deployment onayı değildir. Gerçek ortam erişimi ve insan onayı
olmadan deployment, migration apply veya production verisi değişikliği
yapılmaz.

## Otomatik preflight

```text
npm run release:preflight
```

Komut yalnızca ortam değişkenlerinin varlığını, uzunluk/sözleşme
koşullarını ve kanıt kimliklerini denetler. Secret değerlerini rapora yazmaz
ve deployment başlatmaz. Aşağıdaki kanıtlar olmadan `blocked` sonucu verir:

- doğrulanmış release ve rollback commitleri;
- migration dry-run ve rollback tatbikatı;
- WCAG ve güvenlik kabul kayıtları;
- smoke test kaydı;
- onaylı sağlayıcı sandbox kabul kaydı;
- production için ayrı staging kabulü, deploy onayı ve değişiklik penceresi.

## P4 staging sırası

1. Release commiti ve ayrı rollback commiti sabitlenir.
2. Staging veritabanı yedeği ve geri yükleme sorumlusu insan tarafından
   doğrulanır.
3. Salt-okunur migration kontrolleri çalıştırılır:

   ```text
   npm run business-crm:migrate:check
   npm run accounting:migrate:check
   npm run integrations:migrate:check
   ```

4. Onaylanan staging deployment'i yalnızca sabit release commitinden yapılır.
5. Dry-run raporu temizse yetkili operatör migration apply komutlarını çalıştırır.
6. `TEST_BASE_URL` staging HTTPS originine ayarlanarak `npm run test:smoke`
   çalıştırılır.
7. Gerçek rol hesapları, telefon/tablet/masaüstü, klavye ve ekran okuyucu
   kabul turu yapılır.
8. Onaylı sağlayıcılarda başarı, red, timeout, duplicate ve sıra dışı
   webhook senaryoları tamamlanır.
9. Uygulama rollback'i ve yalnızca migration sahiplik kayıtlarını kullanan
   veri rollback'i ayrı ayrı tatbik edilir. Tarihsel satış, fiyat snapshot'ı,
   tahsilat ve audit kayıtları silinmez.
10. Kanıt kimlikleri kaydedilir ve staging preflight yeniden çalıştırılır.

## P5 production kapısı

Production ancak staging preflight `ready` olduktan sonra planlanabilir.
`PRODUCTION_DEPLOY_APPROVAL_ID` teknik rapordan ayrı, açık insan onayını;
`CHANGE_WINDOW_ID` sorumlu kişi ve geri dönüş süresini gösterir.

Canlıya alma sırası:

1. Mevcut production deployment ve veritabanı yedeği doğrulanır.
2. Sabit release commiti deploy edilir; migration otomatik ve kontrolsüz
   çalıştırılmaz.
3. Yetkili operatör onaylı migration planını uygular.
4. Liveness, readiness ve smoke kontrolleri çalıştırılır.
5. Bir gerçek rol oturumu, bir organizasyon okuma akışı ve kuyruk sağlığı
   kontrol edilir; gerçek ödeme başlatılmaz.
6. Hata oranı, readiness, dead-letter ve kritik audit olayları izlenir.
7. Kabul eşiği bozulursa yeni yazma durdurulur, onaylı rollback commitine
   dönülür ve migration sahiplik kayıtlarına göre geri dönüş uygulanır.
8. Rollback sonrası aynı smoke paketi tekrar çalıştırılır.

## Yerel kanıt

- `npm test`
- `npm run typecheck`
- `npm run lint`
- `npm run build`
- Yerel production sunucusunda `npm run test:smoke`
- Migration entegrasyon ve rollback testleri

Yerel kanıt staging/production kabulünün yerine geçmez.
