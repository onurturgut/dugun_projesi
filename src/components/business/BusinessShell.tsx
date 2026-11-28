import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import styles from "./business.module.css";

export function BusinessShell({ children, detail = false }: { children: React.ReactNode; detail?: boolean }) {
  return <div className={styles.storefrontSite}>
    {detail ? <header className={`${styles.storefrontHeader} ${styles.storefrontDetailHeader}`}>
      <Link href="/" className={styles.storefrontBrand} aria-label="ShineQR ana sayfa"><Image src="/brand/shineqr-lockup.png" alt="ShineQR" width={174} height={52} priority /></Link>
      <label className={styles.headerSearch}><Search size={18} aria-hidden="true" /><span className="sr-only">İşletme veya hizmet ara</span><input placeholder="İşletme, hizmet veya kategori ara" /></label>
    </header> : <div className={styles.directoryBackRow}><Link href="/" className={styles.directoryBack}><ArrowLeft aria-hidden="true" /> Geri Dön</Link></div>}
    <main>{children}</main>
  </div>;
}
