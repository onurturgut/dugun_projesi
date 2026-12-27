import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { accountHasPermission } from "@/lib/access-control";
import { api, type Account } from "@/lib/api";
import type { SaleRecord } from "@/lib/models";
import { money } from "./Expenses";
import styles from "./finance.module.css";

type Sale = SaleRecord & { title?: string };

export function OrganizationSales({ account, filters }: { account: Account; filters: string }) {
  const [selected, setSelected] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sales = useQuery({
    queryKey: ["finance-sales", account.id, filters],
    queryFn: () => api<Sale[]>("/admin/finance/sales?" + filters),
    retry: false,
  });
  const canConfirm = accountHasPermission(account, "commission.manage");
  const partners = useQuery({
    queryKey: ["commission-partners", account.id],
    queryFn: () => api<{ id: string; name: string }[]>("/admin/finance/commission-partners"),
    enabled: canConfirm,
    retry: false,
  });
  return (
    <section className={styles.panel}>
      <header><h2>Organizasyon satışları</h2></header>
      {sales.isLoading && <p role="status">Satışlar yükleniyor…</p>}
      {sales.error && <p role="alert">{sales.error.message}</p>}
      {sales.data?.length === 0 && <p>Bu dönemde satış kaydı yok.</p>}
      {sales.data?.map((sale) => {
        const remaining = sale.gross_cents - (sale.paid_cents || 0);
        const needsApproval = sale.package_code === "custom-quote" && !sale.quote_finance_snapshot;
        return (
          <div key={sale.id}>
            <article className={styles.row}>
              <div>
                <Link href={"/admin/" + sale.wedding_id}>{sale.title || sale.wedding_id}</Link>
                <small>{sale.commission_partner_name || (sale.status === "draft" ? "İşletme seçilmedi" : "Komisyonsuz satış")}</small>
              </div>
              <div>
                <b>{money(sale.gross_cents)}</b>
                <small>{{ paid: "Ödendi", refunded: "İade edildi", cancelled: "İptal edildi", draft: "Ödeme bekliyor" }[sale.status]}</small>
              </div>
              {sale.status === "paid" && sale.commission_partner_id && sale.commission_partner_name && sale.commission_cents > 0 && (
                <div><b>{money(sale.commission_cents)}</b><small>Komisyon · %{sale.commission_rate_bps / 100}</small></div>
              )}
              {sale.status === "draft" && needsApproval && <small>Teklif onayı bekliyor</small>}
              {sale.status === "draft" && !needsApproval && canConfirm && (
                <button className="admin-button" disabled={busy} onClick={() => { setError(""); setSelected(sale.id); }}>
                  Ödemeyi doğrula
                </button>
              )}
            </article>
            {selected === sale.id && (
              <form className={styles.form} onSubmit={async (event) => {
                event.preventDefault();
                if (busy) return;
                const form = new FormData(event.currentTarget);
                setBusy(true);
                setError("");
                try {
                  await api("/admin/sales/" + sale.id + "/confirm-payment", {
                    method: "POST", body: JSON.stringify({
                      payment_reference: form.get("reference"),
                      payment_method: form.get("method"),
                      commission_partner_id: form.get("commission_partner_id") || null,
                      paid_at: new Date().toISOString(),
                      amount_cents: remaining,
                    }),
                  });
                  setSelected(undefined);
                  await sales.refetch();
                } catch (reason) {
                  setError(reason instanceof Error ? reason.message : "Ödeme doğrulanamadı.");
                } finally {
                  setBusy(false);
                }
              }}>
                <label>Ödeme yöntemi<select name="method">
                  <option value="bank_transfer">Havale / EFT</option>
                  <option value="card">Online ödeme</option>
                </select></label>
                <label>İşlem referansı<input name="reference" required minLength={3} maxLength={120} /></label>
                <label>Komisyon alacak işletme
                  <select name="commission_partner_id" defaultValue={sale.commission_partner_id || ""} disabled={busy || !partners.data}>
                    <option value="">Komisyon yok</option>
                    {partners.data?.filter((partner) => !sale.quote_finance_snapshot || partner.id === sale.partner_id)
                      .map((partner) => <option value={partner.id} key={partner.id}>{partner.name}</option>)}
                  </select>
                </label>
                {partners.error && <p role="alert">{partners.error.message}</p>}
                <p>Tahsil edilen tutar <b>{money(remaining)}</b></p>
                {error && <p role="alert">{error}</p>}
                <footer>
                  <button type="button" className="admin-button" disabled={busy} onClick={() => setSelected(undefined)}>Vazgeç</button>
                  <button className="admin-button primary" disabled={busy || !partners.data}>Tam ödemeyi onayla</button>
                </footer>
              </form>
            )}
          </div>
        );
      })}
    </section>
  );
}
