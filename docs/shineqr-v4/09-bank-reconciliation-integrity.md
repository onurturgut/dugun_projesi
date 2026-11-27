# P2.3 — Banka Mutabakatı ve Muhasebe Migration Güvenliği

## Durum

Uygulama kodu ve yerel replica-set kabul testleri tamamlandı. Staging
migration'ı veya gerçek banka sağlayıcısı içe aktarımı uygulanmadı.

## Mutabakat kuralları

- Yalnızca `verified` tahsilat ile `unmatched`, gelen ve aynı tutardaki banka
  hareketi eşleştirilebilir.
- İşletme kimliği bulunan banka hareketi yalnızca aynı işletmenin
  tahsilatıyla eşleştirilebilir.
- Tahsilat kilidi ve banka hareketi durumu aynı MongoDB transaction'ında
  güncellenir.
- Bir tahsilat yalnızca bir banka hareketine bağlanabilir. Bu kural hem
  iyimser transaction kilidi hem de kısmi unique index ile korunur.
- Yarışan iki eşleştirme isteğinden yalnızca biri tamamlanır; kaybeden
  transaction hiçbir yarım kayıt bırakmaz.

## Accounting migration v2

- Dry-run duplicate ön kontrolü uygulamadan önce çalışır.
- Apply ve rollback aynı migration kilidini kullanır.
- Eski organizasyonlara verilen cari kimlik migration işaretiyle saklanır.
- Aynı işletme ve normalize e-posta kimliği aynı kalıcı cari kimliğini
  alır.
- Rollback yalnızca bu migration'ın halen sahip olduğu alanları geri alır;
  sonradan elle değiştirilen cari bağı korunur ve incelemeye bırakılır.
- Eklenen indeksler geriye uyumlu olduğu için rollback sırasında tutulur;
  koleksiyonlardaki tüm indeksleri silen eski riskli davranış kaldırıldı.

## Muhasebe belgesi durum makinesi

- Taslak belge onay bekliyor durumuna alınmadan gönderilemez.
- Sağlayıcıya gönderilmiş belge yalnızca kabul veya red sonucuna geçer.
- Kabul edilmiş ve iptal edilmiş belgeler terminaldir; tarihsel durumları
  yeniden açılamaz.
- Reddedilen belge düzeltme için taslağa döndürülebilir.
- Durum güncellemesi eski durum ve `updated_at` değerini birlikte kontrol
  eder; eşzamanlı ikinci yazma `409` ile reddedilir.
- Audit kaydı hem eski hem yeni durumu saklar.

## Kanıt

- `npm run test:bank-reconciliation`
- `npm run test:accounting-migration`
- `npm test`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

## Kalan kapılar

- Staging dry-run raporunun insan tarafından incelenmesi
- Staging apply ve rollback tatbikatı
- Gerçek banka CSV örneklerinin veri sözleşmesi testi
- Onaylı banka API adaptörü ve sandbox webhook kabulü
