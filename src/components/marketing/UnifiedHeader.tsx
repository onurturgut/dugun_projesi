"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Menu, ShoppingBag, UserRound, X } from "lucide-react";
import { useEffect, useState } from "react";
import { api, type Account } from "@/lib/api";
import { navigation } from "./data";
import styles from "./unified-header.module.css";

function isCurrent(pathname: string, href: string) {
  if (href === "/urunlerimiz") return pathname.startsWith("/urunlerimiz");
  if (href === "/isletmeler")
    return pathname === href || pathname.startsWith(`${href}/`);
  return pathname === href;
}

export function UnifiedHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    let active = true;
    api<Account>("/auth/me")
      .then((current) => {
        if (active) setAccount(current);
      })
      .catch(() => {
        if (active) setAccount(null);
      })
      .finally(() => {
        if (active) setSessionReady(true);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  const signedIn = sessionReady && Boolean(account);
  const accountHref = signedIn ? "/admin" : "/auth";
  const favoritesHref = signedIn ? "/favoriler" : "/auth?returnTo=%2Ffavoriler";

  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand} aria-label="ShineQR ana sayfa">
        <Image
          src="/brand/shineqr-lockup.png"
          alt="ShineQR"
          width={174}
          height={52}
          priority
        />
      </Link>
      <nav className={styles.desktopNav} aria-label="Ana menü">
        {navigation.map((item) => (
          <Link
            className={
              isCurrent(pathname, item.href) ? styles.current : undefined
            }
            href={item.href}
            key={item.href}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className={styles.headerActions}>
        <Link
          href={favoritesHref}
          className={styles.iconLink}
          aria-label="Favorilerim"
        >
          <Heart aria-hidden="true" />
        </Link>
        <Link href="/sepet" className={styles.cartLink} aria-label="Sepeti aç">
          <ShoppingBag aria-hidden="true" />
          Sepet
        </Link>
        <Link href={accountHref} className={styles.partnerButton}>
          <UserRound aria-hidden="true" />
          {signedIn ? "Hesabım" : "Giriş Yap"}
        </Link>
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
          <button
            className={styles.backdrop}
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Menüyü kapat"
          />
          <aside className={styles.mobilePanel} aria-label="Mobil menü">
            <div className={styles.mobileHeading}>
              <Image
                src="/brand/shineqr-lockup.png"
                alt="ShineQR"
                width={150}
                height={46}
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Menüyü kapat"
              >
                <X aria-hidden="true" />
              </button>
            </div>
            <nav>
              {navigation.map((item) => (
                <Link
                  className={
                    isCurrent(pathname, item.href) ? styles.current : undefined
                  }
                  href={item.href}
                  key={item.href}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className={styles.mobileActions}>
              <Link href={favoritesHref}>
                <Heart aria-hidden="true" />
                Favorilerim
              </Link>
              <Link href="/sepet">
                <ShoppingBag aria-hidden="true" />
                Sepet
              </Link>
              <Link href={accountHref} className={styles.mobilePartner}>
                <UserRound aria-hidden="true" />
                {signedIn ? "Hesabım" : "Giriş Yap"}
              </Link>
            </div>
          </aside>
        </div>
      ) : null}
    </header>
  );
}
