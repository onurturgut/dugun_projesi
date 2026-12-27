"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Moon, Sun } from "lucide-react";
import { useLayoutEffect, useState } from "react";
import styles from "./auth.module.css";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [dark, setDark] = useState(false);

  useLayoutEffect(() => {
    setDark(document.documentElement.dataset.authTheme === "dark");
  }, []);

  function toggleTheme() {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.authTheme = next;
    setDark(!dark);
    try {
      localStorage.setItem("shineqr-auth-theme", next);
    } catch {
      // The current page can still switch themes when storage is unavailable.
    }
  }

  return (
    <main>
      <div className={styles.page}>
        <div className={styles.scene} aria-hidden="true">
          <Image
            src={dark ? "/auth-wedding-night.png" : "/auth-wedding-day.png"}
            alt=""
            fill
            sizes="(max-width: 760px) 100vw, 50vw"
            priority
          />
        </div>
        <div className={styles.formPanel}>
          <header className={styles.topbar}>
            <Link href="/" className={styles.homeLink}>
              <ArrowLeft size={18} aria-hidden="true" /> Ana sayfa
            </Link>
            <Link href="/" aria-label="ShineQR ana sayfa">
              <Image
                src="/brand/shineqr-lockup-transparent.png"
                alt="ShineQR"
                width={132}
                height={46}
                priority
              />
            </Link>
            <button
              type="button"
              className={styles.themeToggle}
              onClick={toggleTheme}
              aria-label={dark ? "Gündüz moduna geç" : "Gece moduna geç"}
            >
              {dark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </header>
          <div className={styles.formBody}>{children}</div>
          <footer className={styles.footer}>
            <Link href="/iletisim">Yardım ve destek</Link>
            <Link href="/hukuki/kvkk-aydinlatma">KVKK aydınlatma metni</Link>
          </footer>
        </div>
      </div>
    </main>
  );
}
