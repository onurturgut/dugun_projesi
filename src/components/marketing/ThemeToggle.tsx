"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import styles from "./unified-header.module.css";

type Theme = "light" | "dark";

const storageKey = "shineqr-marketing-theme";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const sync = () => setTheme(document.documentElement.dataset.marketingTheme === "dark" ? "dark" : "light");
    const onStorage = (event: StorageEvent) => {
      if (event.key !== storageKey) return;
      document.documentElement.dataset.marketingTheme = event.newValue === "dark" ? "dark" : "light";
      sync();
    };
    sync();
    const alternate = new Image();
    alternate.src = document.documentElement.dataset.marketingTheme === "dark"
      ? "/marketing/damask-day.webp" : "/marketing/abstract-night.webp";
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    document.documentElement.dataset.marketingTheme = nextTheme;
    try {
      window.localStorage.setItem(storageKey, nextTheme);
    } catch {
      // The current page can still switch themes when storage is unavailable.
    }
  };

  return (
    <button
      type="button"
      className={styles.iconLink}
      onClick={toggleTheme}
      aria-label={theme === "light" ? "Gece moduna geç" : "Gündüz moduna geç"}
      aria-pressed={theme === "dark"}
      title={theme === "light" ? "Gece moduna geç" : "Gündüz moduna geç"}
    >
      {theme === "light" ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
    </button>
  );
}
