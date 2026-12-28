"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Heart, ShoppingBag, UserRound, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api, type Account } from "@/lib/api";
import { navigation } from "./data";
import { CartPanel, FavoritesPanel } from "./ShoppingPanel";
import { ThemeToggle } from "./ThemeToggle";
import styles from "./unified-header.module.css";

function isCurrent(pathname: string, href: string) {
  if (href === "/urunlerimiz") return pathname.startsWith("/urunlerimiz");
  if (href === "/isletmeler")
    return pathname === href || pathname.startsWith(`${href}/`);
  return pathname === href;
}

const panelTitles = { menu: "Mobil menü", favorites: "Favorilerim", cart: "Sepetim" };
type Panel = keyof typeof panelTitles;

export function UnifiedHeader() {
  const pathname = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<Panel>("menu");
  const [account, setAccount] = useState<Account | null>(null);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    menu.current?.close();
  }, [pathname]);

  useEffect(() => {
    if (!open || panel !== "menu") return;
    const desktop = window.matchMedia("(width > 860px)");
    const closeOnDesktop = () => {
      if (desktop.matches) menu.current?.close();
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [open, panel]);

  useEffect(() => {
    if (!open) return;
    if (!menu.current?.open) menu.current?.showModal();
    menu.current?.querySelector("button")?.focus();
  }, [open, panel]);

  function openPanel(next: Panel) {
    setPanel(next);
    setOpen(true);
  }

  function closeMenu() {
    menu.current?.close();
  }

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

  return (
    <header className={styles.header} data-site-header>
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
        <ThemeToggle />
        <button type="button" className={styles.iconLink} aria-label="Favorilerim"
          aria-haspopup="dialog" aria-expanded={open && panel === "favorites"}
          onClick={() => openPanel("favorites")}>
          <Heart aria-hidden="true" />
        </button>
        <button type="button" className={styles.cartLink} aria-label="Sepeti aç"
          aria-haspopup="dialog" aria-expanded={open && panel === "cart"}
          onClick={() => openPanel("cart")}>
          <ShoppingBag aria-hidden="true" />
          Sepet
        </button>
        <Link href={accountHref} className={styles.partnerButton}>
          <UserRound aria-hidden="true" />
          {signedIn ? "Hesabım" : "Giriş Yap"}
        </Link>
      </div>
      <button
        className={styles.menuButton}
        type="button"
        aria-expanded={open && panel === "menu"}
        aria-controls="unified-mobile-navigation"
        aria-haspopup="dialog"
        aria-label="Menüyü aç"
        onClick={() => openPanel("menu")}
      >
        <span aria-hidden="true" />
      </button>
      <dialog
        ref={menu}
        id="unified-mobile-navigation"
        className={styles.mobilePanel}
        aria-label={panelTitles[panel]}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeMenu();
        }}
      >
        <div className={styles.panelContent}>
          <div className={styles.mobileHeading}>
            {panel !== "menu" ? <h2>{panelTitles[panel]}</h2> : (
            <Link href="/" aria-label="ShineQR ana sayfa" onClick={closeMenu}>
              <Image
                src="/brand/shineqr-lockup.png"
                alt="ShineQR"
                width={150}
                height={46}
              />
            </Link>
            )}
            <button type="button" onClick={closeMenu} aria-label={panel === "menu" ? "Menüyü kapat" : "Paneli kapat"}>
              <X aria-hidden="true" />
            </button>
          </div>
          {panel === "menu" ? <>
          <nav aria-label="Ana menü">
            {navigation.map((item) => (
              <Link
                aria-current={isCurrent(pathname, item.href) ? "page" : undefined}
                href={item.href}
                key={item.href}
                onClick={closeMenu}
              >
                {item.label}
                <ArrowUpRight aria-hidden="true" />
              </Link>
            ))}
          </nav>
          <div className={styles.mobileActions}>
            <button type="button" onClick={() => openPanel("favorites")}>
              <Heart aria-hidden="true" />
              Favorilerim
            </button>
            <button type="button" onClick={() => openPanel("cart")}>
              <ShoppingBag aria-hidden="true" />
              Sepet
            </button>
            <Link href={accountHref} className={styles.mobilePartner} onClick={closeMenu}>
              <UserRound aria-hidden="true" />
              {signedIn ? "Hesabım" : "Giriş Yap"}
            </Link>
          </div>
          </> : open && (panel === "favorites" ? <FavoritesPanel close={closeMenu} /> : <CartPanel close={closeMenu} />)}
        </div>
      </dialog>
    </header>
  );
}
