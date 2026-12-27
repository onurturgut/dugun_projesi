import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { money } from "./Expenses";
import styles from "./finance.module.css";

type Summary = {
  sales: number;
  count: number;
  commission: number;
  paid: number;
  planned: number;
  accounts: { name: string; paid: number; planned: number }[];
};

export function Dashboard({ filters, accountId }: { filters: string; accountId: string }) {
  const { data, error } = useQuery({
    queryKey: ["finance-dashboard", accountId, filters],
    queryFn: () => api<Summary>("/admin/finance/dashboard?" + filters),
    retry: false,
    staleTime: 0,
  });
  if (error) return <p role="alert">{error.message}</p>;
  if (!data) return <p role="status">Finans özeti yükleniyor…</p>;
  const cards = [
    { title: "Toplam satış", value: data.sales, note: data.count + " ödemesi onaylanmış satış" },
    { title: "Toplam gider", value: data.paid, note: "Planlanan " + money(data.planned) },
    { title: "İşletme komisyonları", value: data.commission, note: "Ödenmiş satışlardan doğan komisyon" },
    { title: "Kalan tutar", value: data.sales - data.paid - data.commission, note: "Satış − ödenen gider − komisyon" },
  ];
  return (
    <>
      <section className={styles.dashboard} aria-label="Finans özeti">
        {cards.map(({ title, value, note }) => (
          <article key={title}>
            <h2>{title}</h2>
            <strong>{money(value)}</strong>
            <small>{note}</small>
          </article>
        ))}
      </section>
      <p>Satışlar KDV dahil ve ödeme tarihine göre hesaplanır. Planlanan giderler kalan tutardan düşülmez.</p>
      <section className={styles.panel}>
        <header><h2>Hesaplara göre giderler</h2></header>
        {!data.accounts.length && <p>Bu dönemde gider kaydı yok.</p>}
        {data.accounts.map((account) => (
          <article key={account.name} className={styles.row + " " + styles.accountRow}>
            <b>{account.name || "Hesap belirtilmemiş"}</b>
            <div><small>Ödenen</small><b>{money(account.paid)}</b></div>
            <div><small>Planlanan</small><b>{money(account.planned)}</b></div>
          </article>
        ))}
      </section>
    </>
  );
}
