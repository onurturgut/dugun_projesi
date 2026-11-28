import Image from "next/image";
import Link from "next/link";
import { Menu, Search } from "lucide-react";
import styles from "./business.module.css";

export function BusinessShell({
  children,
  detail = false,
}: {
  children: React.ReactNode;
  detail?: boolean;
}) {
  return (
    <div className={styles.storefrontSite}>
      <header
        className={`${styles.storefrontHeader} ${detail ? styles.storefrontDetailHeader : ""}`}
      >
        <Link href="/" className={styles.storefrontBrand} aria-label="ShineQR ana sayfa">
          <Image src="/brand/shineqr-lockup.png" alt="ShineQR" width={174} height={52} priority />
        </Link>
        {!detail ? (
          <nav aria-label="İşletme vitrini menüsü">
            <Link className={styles.currentNav} href="/isletmeler">İşletmeler</Link>
            <Link href="/isletmeler">Hizmetler</Link>
            <Link href="/nasil-calisir">Nasıl Çalışır?</Link>
          </nav>
        ) : null}
        <label className={styles.headerSearch}>
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">İşletme veya hizmet ara</span>
          <input placeholder="İşletme, hizmet veya kategori ara" />
        </label>
        {!detail ? <details className={styles.storefrontMenu}>
          <summary aria-label="Menüyü aç"><Menu /></summary>
          <div>
            <Link href="/isletmeler">İşletmeler</Link>
            <Link href="/isletmeler">Hizmetler</Link>
            <Link href="/nasil-calisir">Nasıl Çalışır?</Link>
          </div>
        </details> : null}
      </header>
      <main>{children}</main>
    </div>
  );
}
