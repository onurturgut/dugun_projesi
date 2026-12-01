"use client";

import { useEffect, useState } from "react";
import styles from "./marketing.module.css";

type PublicPartner = { id: string; name: string; logo_url: string };

export function HomePartnerStrip() {
  const [partners, setPartners] = useState<PublicPartner[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = window.setTimeout(() => {
      if (active) setPartners([]);
      controller.abort();
    }, 8_000);
    fetch("/api/partners", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Partnerler yüklenemedi.");
        return (await response.json()) as PublicPartner[];
      })
      .then((items) => {
        if (active) setPartners(items);
      })
      .catch(() => {
        if (active) setPartners([]);
      })
      .finally(() => window.clearTimeout(timeout));
    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  return (
    <section className={styles.partnerStrip} aria-labelledby="home-partners-title">
      <p id="home-partners-title" className={styles.eyebrow}>İŞ ORTAKLARIMIZ</p>
      {partners?.length ? (
        <div className={styles.partnerMarquee}>
          <div className={styles.partnerMarqueeTrack}>
            {[false, true].map((duplicate) => (
              <div className={styles.partnerMarqueeGroup} aria-hidden={duplicate || undefined} key={String(duplicate)}>
                {partners.map((partner) => (
                  <span key={`${duplicate}-${partner.id}`}>{partner.name}</span>
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <span>{partners === null ? "İş ortaklarımız yükleniyor…" : "Doğrulanmış iş ortaklarımız yakında burada."}</span>
      )}
    </section>
  );
}
