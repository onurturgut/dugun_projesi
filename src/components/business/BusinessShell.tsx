import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { navigation } from "@/components/marketing/data";
import styles from "./business.module.css";

export function BusinessShell({ children, detail = false }: { children: React.ReactNode; detail?: boolean }) {
  return <div className={styles.storefrontSite}>
    <header className={`${styles.storefrontHeader} ${detail ? styles.storefrontDetailHeader : ""}`}>
      <Link href="/" className={styles.storefrontBrand} aria-label="ShineQR ana sayfa"><Image src="/brand/shineqr-lockup.png" alt="ShineQR" width={174} height={52} priority /></Link>
      <nav aria-label="Ana menü">{navigation.map((item) => <Link className={item.href === "/isletmeler" ? styles.currentNav : undefined} href={item.href} key={item.href}>{item.label}</Link>)}</nav>
      <Link href="/isletmeler-icin" className={styles.partnerButton}>İşletmenizi Ekleyin</Link>
    </header>
    {detail ? <div className={styles.directoryBackRow}><Link href="/isletmeler" className={styles.directoryBack}><ArrowLeft aria-hidden="true" /> İşletmelere Dön</Link></div> : null}
    <main>{children}</main>
  </div>;
}
