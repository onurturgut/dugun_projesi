"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShoppingBag, X } from "lucide-react";
import { useEffect, useState } from "react";
import { navigation } from "./data";
import styles from "./unified-header.module.css";

function isCurrent(pathname: string, href: string) {
  if (href === "/urunlerimiz") return pathname.startsWith("/urunlerimiz");
  if (href === "/isletmeler") return pathname === href || pathname.startsWith(`${href}/`);
  return pathname === href;
}

export function UnifiedHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand} aria-label="ShineQR ana sayfa">
        <Image src="/brand/shineqr-lockup.png" alt="ShineQR" width={174} height={52} priority />
      </Link>
      <nav className={styles.desktopNav} aria-label="Ana menü">
        {navigation.map((item) => (
          <Link
            className={isCurrent(pathname, item.href) ? styles.current : undefined}
            href={item.href}
            key={item.href}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className={styles.headerActions}>
        <Link href="/sepet" className={styles.cartLink} aria-label="Sepeti aç"><ShoppingBag aria-hidden="true" />Sepet</Link>
        <Link href="/auth" className={styles.partnerButton}>Giriş Yap</Link>
      </div>
      <button
        className={styles.menuButton}
        type="button"
        aria-expanded={open}
        aria-controls="unified-mobile-navigation"
        aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </button>
      {open ? (
        <div className={styles.mobileLayer} id="unified-mobile-navigation">
          <button className={styles.backdrop} type="button" onClick={() => setOpen(false)} aria-label="Menüyü kapat" />
          <aside className={styles.mobilePanel} aria-label="Mobil menü">
            <div className={styles.mobileHeading}>
              <Image src="/brand/shineqr-lockup.png" alt="ShineQR" width={150} height={46} />
              <button type="button" onClick={() => setOpen(false)} aria-label="Menüyü kapat"><X aria-hidden="true" /></button>
            </div>
            <nav>
              {navigation.map((item) => (
                <Link className={isCurrent(pathname, item.href) ? styles.current : undefined} href={item.href} key={item.href}>
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className={styles.mobileActions}><Link href="/sepet"><ShoppingBag aria-hidden="true" />Sepet</Link><Link href="/auth" className={styles.mobilePartner}>Giriş Yap</Link></div>
          </aside>
        </div>
      ) : null}
    </header>
  );
}
