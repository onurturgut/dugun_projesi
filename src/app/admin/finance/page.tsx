"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AdminShell } from "@/components/admin/AdminShell";
import { api, type Account } from "@/lib/api";
import { checkoutOrderStatusLabel } from "@/lib/checkout-order";
import { PARTNER_COMMISSION_BPS } from "@/lib/finance";
import type { CheckoutOrder } from "@/lib/models";
import { Expenses, money } from "./Expenses";
import { OrganizationSales } from "./OrganizationSales";
import { Dashboard } from "./Dashboard";
import styles from "./finance.module.css";

type Order = Pick<CheckoutOrder, "id" | "order_number" | "status" | "gross_cents" | "created_at" |
  "partner_reference" | "referral_commission"> & { customer?: { full_name: string } };
type Report = {
  platform: boolean;
  code: string | null;
  items: Order[];
  totals: { status: string; count: number; gross: number; commission: number }[];
  partners: { id: string; name: string }[];
  organizationSales?: { id: string; occurred_at: string; gross_cents: number; commission_cents: number; commission_rate_bps: number }[];
};

const dateFormat = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeZone: "Europe/Istanbul" });
const summaries = { paid: "Ödendi", pending: "Ödeme bekliyor", cancelled: "İptal edildi" };

function ShareCode({ code }: { code: string | null }) {
  const [message, setMessage] = useState("");
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Kopyalandı");
    } catch {
      setMessage("Kopyalamak için kodu veya bağlantıyı seçin.");
    }
  }
  if (!code) return <p>İşletmenize henüz davet kodu atanmadı.</p>;
  const link = new URL("/?ref=" + encodeURIComponent(code), window.location.origin).href;
  return (
    <section className={styles.share}>
      <div><h2>Davet kodum</h2><strong>{code}</strong></div>
      <button className="admin-button" onClick={() => copy(code)}>Kodu kopyala</button>
      <button className="admin-button primary" onClick={() => copy(link)}>Bağlantıyı kopyala</button>
      <a href={link}>{link}</a>
      <span role="status">{message}</span>
    </section>
  );
}

function OrderRow({ order, platform }: { order: Order; platform: boolean }) {
  const reference = order.partner_reference;
  const commission = order.referral_commission;
  return (
    <article className={styles.row}>
      <div>
        {platform ? <Link href={"/admin/checkout-orders/" + order.id}>{order.order_number}</Link> : <strong>{order.order_number}</strong>}
        <small>{dateFormat.format(new Date(order.created_at))} {order.customer?.full_name && " · " + order.customer.full_name}</small>
      </div>
      <div><b>{order.status === "awaiting_quote" ? "—" : money(order.gross_cents)}</b><small>{checkoutOrderStatusLabel[order.status]}</small></div>
      {reference && (
        <div>
          <b>{reference.partner_name}</b><small>{reference.code}</small>
        </div>
      )}
      {reference && (
        <div>
          {order.status === "paid" && commission ? (
            <><b>{money(commission.amount_cents)}</b><small>%{commission.rate_bps / 100} · {money(commission.eligible_net_cents)} KDV hariç</small></>
          ) : <small>{order.status === "paid" ? "Komisyon kaydı yok" : checkoutOrderStatusLabel[order.status]}</small>}
        </div>
      )}
    </article>
  );
}

function FinanceReport({ account }: { account: Account }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [partner, setPartner] = useState("");
  const [page, setPage] = useState(1);
  const platform = account.role === "platform";
  const [tab, setTab] = useState<"dashboard" | "orders" | "commissions" | "expenses" | "sales">(platform ? "dashboard" : "orders");
  const dates = new URLSearchParams();
  if (from) dates.set("from", from);
  if (to) dates.set("to", to);
  const params = new URLSearchParams(dates);
  if (partner) params.set("partner", partner);
  if (tab === "commissions") params.set("referred", "true");
  params.set("page", String(page));
  const report = useQuery({
    queryKey: ["finance-orders", account.id, params.toString()],
    queryFn: () => api<Report>("/admin/finance/orders?" + params),
    retry: false,
    enabled: (tab === "orders" || tab === "commissions") && (!from || !to || from <= to),
  });
  const data = report.data;
  const total = data?.totals.reduce((sum, item) => sum + item.count, 0) || 0;
  return (
    <div className={styles.finance}>
      <header>
        <h1>{platform ? "Finans" : "Davet kodu ve komisyon"}</h1>
        <p>ShineQR ödemeyi tek seferde alır. İşletme komisyonu KDV hariç uygun tutarın %{PARTNER_COMMISSION_BPS / 100}’idir.</p>
      </header>
      {!platform && data && <ShareCode code={data.code} />}
      <div className={styles.controls}>
        <label>Başlangıç<input type="date" value={from} max={to} onChange={(e) => { setFrom(e.target.value); setPage(1); }} /></label>
        <label>Bitiş<input type="date" value={to} min={from} onChange={(e) => { setTo(e.target.value); setPage(1); }} /></label>
        {platform && (tab === "orders" || tab === "commissions") && (
          <label>İşletme<select value={partner} onChange={(e) => { setPartner(e.target.value); setPage(1); }}>
            <option value="">Tümü</option>
            {data?.partners.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select></label>
        )}
        <button className="admin-button" onClick={() => { setFrom(""); setTo(""); setPartner(""); setPage(1); }}>Filtreleri temizle</button>
      </div>
      {platform && <nav aria-label="Finans bölümleri">
        {(["dashboard", "orders", "commissions", "expenses", "sales"] as const).map((item) => (
          <button key={item} aria-pressed={tab === item} onClick={() => { setTab(item); setPage(1); }}>
            {{ dashboard: "Dashboard", orders: "Siparişler", commissions: "İşletme komisyonları", expenses: "Giderler", sales: "Organizasyon satışları" }[item]}
          </button>
        ))}
      </nav>}
      {from && to && from > to ? <p role="alert">Tarih aralığını kontrol edin.</p> :
        tab === "dashboard" ? <Dashboard filters={dates.toString()} accountId={account.id} /> :
        tab === "expenses" ? <Expenses filters={dates.toString()} /> :
        tab === "sales" ? <OrganizationSales account={account} filters={dates.toString()} /> :
        report.error ? <p role="alert">{report.error.message}</p> :
        !data ? <p role="status">Siparişler yükleniyor…</p> : (
          <>
            <section className={styles.totals}>
              {Object.entries(summaries).map(([status, title]) => {
                const item = data.totals.find((row) => row.status === status);
                return <div key={status}><small>{title} · {item?.count || 0} sipariş</small><strong>{money(item?.gross || 0)}</strong></div>;
              })}
            </section>
            <section className={styles.panel}>
              <header>
                <h2>{tab === "orders" && platform ? "Siparişler" : "Yönlendirilen siparişler"}</h2>
                <span>Sipariş komisyonu <b>{money(data.totals.find((row) => row.status === "paid")?.commission || 0)}</b></span>
              </header>
              <small>Sipariş tutarları KDV dahil.</small>
              {data.items.map((order) => <OrderRow key={order.id} order={order} platform={data.platform} />)}
              {!data.items.length && <p>Bu seçimde sipariş bulunamadı.</p>}
              {total > 25 && <footer>
                <button className="admin-button" disabled={page === 1} onClick={() => setPage(page - 1)}>Önceki</button>
                <span>{page} / {Math.ceil(total / 25)}</span>
                <button className="admin-button" disabled={page * 25 >= total} onClick={() => setPage(page + 1)}>Sonraki</button>
              </footer>}
            </section>
            {!platform && !!data.organizationSales?.length && (
              <section className={styles.panel}>
                <header>
                  <h2>Organizasyon satışları</h2>
                  <span>Komisyon <b>{money(data.organizationSales.reduce((sum, sale) => sum + sale.commission_cents, 0))}</b></span>
                </header>
                {data.organizationSales.map((sale) => (
                  <article key={sale.id} className={styles.row}>
                    <div>{dateFormat.format(new Date(sale.occurred_at))}</div>
                    <div><b>{money(sale.gross_cents)}</b><small>Satış tutarı</small></div>
                    <div><b>{money(sale.commission_cents)}</b><small>Komisyon · %{sale.commission_rate_bps / 100}</small></div>
                  </article>
                ))}
              </section>
            )}
          </>
        )}
    </div>
  );
}

export default function FinancePage() {
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<Account>("/auth/me") });
  return <AdminShell>{me.data && <FinanceReport key={me.data.id} account={me.data} />}</AdminShell>;
}
