import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ExpenseRecord } from "@/lib/models";
import styles from "./finance.module.css";

const currency = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" });
export const money = (cents: number) => currency.format(cents / 100);

export function Expenses({ filters }: { filters: string }) {
  const queryClient = useQueryClient();
  const [account, setAccount] = useState("");
  const [editing, setEditing] = useState<ExpenseRecord | null>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const expenses = useQuery({
    queryKey: ["expenses", filters],
    queryFn: () => api<ExpenseRecord[]>("/admin/finance/expenses?" + filters),
    retry: false,
  });
  const accounts = [...new Set(expenses.data?.map((row) => row.payment_account).filter(Boolean))];
  const rows = (expenses.data || []).filter((row) => !account || row.payment_account === account);
  const paid = rows.reduce((sum, row) => sum + (row.payment_status === "paid" ? row.amount_cents : 0), 0);
  const planned = rows.reduce((sum, row) => sum + (row.payment_status === "planned" ? row.amount_cents : 0), 0);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amount = String(form.get("amount")).replace(",", ".");
    const [whole, fraction = ""] = amount.split(".");
    const body = {
      name: form.get("name"),
      category: form.get("category"),
      payment_account: form.get("payment_account"),
      amount_cents: Number(whole + fraction.padEnd(2, "0")),
      payment_date: form.get("payment_date"),
      payment_status: form.get("payment_status"),
      order_id: form.get("order_id"),
      ...(!editing && { kind: "variable", recurrence: "once" }),
    };
    const file = form.get("file");
    if (file instanceof File && file.size) {
      if (file.size > 4 * 1024 * 1024) {
        setError("Belge boyutu en fazla 4 MB olabilir.");
        return;
      }
      const upload = new FormData();
      upload.set("fields", JSON.stringify(body));
      upload.set("file", file);
      await change(editing?.id, upload);
    } else {
      await change(editing?.id, JSON.stringify(body));
    }
  }

  async function change(id?: string, body?: string | FormData) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api("/admin/finance/expenses" + (id ? "/" + id : ""), {
        method: !body ? "DELETE" : id ? "PATCH" : "POST",
        body,
      });
      setEditing(undefined);
      setAccount("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["expenses"] }),
        queryClient.invalidateQueries({ queryKey: ["finance-dashboard"] }),
      ]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Gider kaydedilemedi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.panel}>
      <header>
        <h2>Giderler</h2>
        <button className="admin-button primary" disabled={busy} onClick={() => setEditing(null)}>Gider ekle</button>
      </header>
      <p>Ödenen <b>{money(paid)}</b> · Planlanan <b>{money(planned)}</b></p>
      {accounts.length > 0 && <div className={styles.controls}>
        <label>Hesaba göre filtrele
          <select value={account} onChange={(event) => setAccount(event.target.value)}>
            <option value="">Tüm hesaplar</option>
            {accounts.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
      </div>}
      {(error || expenses.error) && <p role="alert">{error || expenses.error?.message}</p>}
      {editing !== undefined && (
        <form className={styles.form} onSubmit={save} key={editing?.id || "new"}>
          <label>Gider adı<input name="name" required minLength={2} maxLength={160} defaultValue={editing?.name} /></label>
          <label>Kategori<input name="category" required minLength={2} maxLength={80} defaultValue={editing?.category} /></label>
          <label>Gider hesabı
            <input name="payment_account" required maxLength={100} list="expense-accounts"
              placeholder="Banka, kasa veya kart adı" defaultValue={editing?.payment_account} />
            <datalist id="expense-accounts">{accounts.map((name) => <option key={name} value={name} />)}</datalist>
          </label>
          <label>Tutar (₺)<input name="amount" required inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" defaultValue={editing && (editing.amount_cents / 100).toFixed(2) || ""} /></label>
          <label>Ödeme tarihi<input name="payment_date" type="date" required defaultValue={editing?.payment_date || new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" })} /></label>
          <label>Durum<select name="payment_status" defaultValue={editing?.payment_status}>
            <option value="paid">Ödendi</option>
            <option value="planned">Planlandı</option>
          </select></label>
          <label>Sipariş kimliği (isteğe bağlı)<input name="order_id" defaultValue={editing?.order_id} /></label>
          <label className={styles.document}>
            {editing?.attachment ? "Belgeyi değiştir" : "Gider belgesi"}
            <input name="file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" />
            <small>PDF, JPG, PNG veya WebP · En fazla 4 MB</small>
            {editing?.attachment && <small>Mevcut belge · {editing.attachment.name}</small>}
          </label>
          <footer>
            <button type="button" className="admin-button" disabled={busy} onClick={() => setEditing(undefined)}>Vazgeç</button>
            <button className="admin-button primary" disabled={busy}>Kaydet</button>
          </footer>
        </form>
      )}
      {expenses.isLoading && <p role="status">Giderler yükleniyor…</p>}
      {expenses.data && !rows.length && <p>Bu dönemde gider kaydı yok.</p>}
      {rows.map((row) => (
        <article className={styles.row} key={row.id}>
          <div>
            <b>{row.name}</b>
            <small>{row.category} · {row.payment_date.split("-").reverse().join(".")}</small>
            <small>{row.payment_account || "Hesap belirtilmemiş"}</small>
            {row.attachment && <a href={`/api/admin/finance/expenses/${row.id}/attachment`} download>
              {row.attachment.name} · İndir
            </a>}
          </div>
          <div><b>{money(row.amount_cents)}</b><small>{row.payment_status === "paid" ? "Ödendi" : "Planlandı"}</small></div>
          <button className="admin-button" disabled={busy} onClick={() => setEditing(row)}>Düzenle</button>
          <button className="admin-button" disabled={busy} onClick={() => {
            if (window.confirm(row.name + " giderini arşivlemek istiyor musunuz?")) void change(row.id);
          }}>Arşivle</button>
        </article>
      ))}
    </section>
  );
}
