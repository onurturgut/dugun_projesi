"use client";

import { PackagePlus, Trash2 } from "lucide-react";

export type InitialCatalogItem = {
  kind: "service" | "product" | "package"; name: string; description: string; category: string;
  price_display: "quote_only" | "from" | "fixed"; gross_price_lira: string; unit_label: string;
};

const emptyItem = (): InitialCatalogItem => ({ kind: "service", name: "", description: "", category: "", price_display: "quote_only", gross_price_lira: "", unit_label: "" });

export function InitialCatalogEditor({ value, onChange }: { value: InitialCatalogItem[]; onChange: (items: InitialCatalogItem[]) => void }) {
  function update(index: number, patch: Partial<InitialCatalogItem>) { onChange(value.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item)); }
  return <div className="initial-catalog-editor">
    <header><div><PackagePlus size={20} /><span><strong>İlk ürün ve hizmetler</strong><small>Mağaza açıldığında kataloğunuz hazır olsun.</small></span></div><button type="button" className="admin-button" onClick={() => onChange([...value, emptyItem()])}><PackagePlus size={15} /> Kayıt ekle</button></header>
    {!value.length ? <div className="admin-empty">Henüz katalog kaydı eklenmedi. Bu adım isteğe bağlıdır.</div> : null}
    {value.map((item, index) => <article key={index}>
      <div className="initial-catalog-title"><strong>Kayıt {index + 1}</strong><button type="button" aria-label={`Kayıt ${index + 1} sil`} onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}><Trash2 size={16} /></button></div>
      <div className="partner-wizard-fields">
        <label className="form-field"><span>Tür</span><select value={item.kind} onChange={(e) => update(index, { kind: e.target.value as InitialCatalogItem["kind"] })}><option value="service">Hizmet</option><option value="product">Ürün</option><option value="package">Paket</option></select><small className="catalog-field-help">Sunduğunuz bir iş için Hizmet, fiziksel bir ürün için Ürün, birden fazla içeriği birlikte satıyorsanız Paket seçin.</small></label>
        <label className="form-field"><span>Kategori</span><input value={item.category} maxLength={100} placeholder="Örn. Düğün Çekimi" onChange={(e) => update(index, { category: e.target.value })} /><small className="catalog-field-help">Benzer kayıtları gruplandıran hizmet veya ürün başlığını yazın. Örnek: Albümler, Davetiyeler, Salon Paketleri.</small></label>
        <label className="form-field"><span>Ad</span><input value={item.name} maxLength={160} placeholder="Örn. Tam Gün Düğün Hikâyesi" onChange={(e) => update(index, { name: e.target.value })} /><small className="catalog-field-help">Müşterinin mağazada göreceği açık ve ayırt edici ürün veya hizmet adını girin.</small></label>
        <label className="form-field"><span>Fiyat görünümü</span><select value={item.price_display} onChange={(e) => update(index, { price_display: e.target.value as InitialCatalogItem["price_display"], gross_price_lira: e.target.value === "quote_only" ? "" : item.gross_price_lira })}><option value="quote_only">Teklif al</option><option value="from">Başlangıç fiyatı</option><option value="fixed">Sabit fiyat</option></select><small className="catalog-field-help">Fiyat değişkense Teklif al, en düşük tutarı gösterecekseniz Başlangıç fiyatı, tek fiyat varsa Sabit fiyat seçin.</small></label>
        {item.price_display !== "quote_only" ? <label className="form-field"><span>KDV dahil fiyat (₺)</span><input inputMode="decimal" value={item.gross_price_lira} placeholder="0,00" onChange={(e) => update(index, { gross_price_lira: e.target.value.replace(/[^0-9.,]/g, "") })} /><small className="catalog-field-help">Müşteriye gösterilecek onaylı KDV dahil satış fiyatını TL olarak girin.</small></label> : null}
        <label className="form-field"><span>Birim</span><input value={item.unit_label} maxLength={40} placeholder="adet, paket, organizasyon" onChange={(e) => update(index, { unit_label: e.target.value })} /><small className="catalog-field-help">Fiyatın neyin karşılığı olduğunu yazın. Örnek: adet, paket, kişi, saat veya organizasyon.</small></label>
        <label className="form-field partner-settings-wide"><span>Açıklama</span><textarea value={item.description} maxLength={1200} rows={3} placeholder="Kapsama dahil olan hizmetleri, teslimatı ve önemli ayrıntıları yazın." onChange={(e) => update(index, { description: e.target.value })} /><small className="catalog-field-help">Müşterinin ne alacağını net anlatın. En az 10, en fazla 1.200 karakter kullanın.</small></label>
      </div>
    </article>)}
  </div>;
}
