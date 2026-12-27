import type { Metadata } from "next";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import styles from "@/components/marketing/marketing.module.css";

export const metadata: Metadata = {
  title: "Paketler",
  description: "Yakın zamanda güncel paketler yayınlanacaktır.",
};

export default function PricingPage() {
  return (
    <MarketingShell>
      <main className={styles.packageAnnouncement}>
        <h1>Yakın zamanda <em>güncel paketler</em> yayınlanacaktır.</h1>
      </main>
    </MarketingShell>
  );
}
