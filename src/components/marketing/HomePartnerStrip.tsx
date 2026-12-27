"use client";

import { useEffect, useState } from "react";
import styles from "./marketing.module.css";

type PublicPartner = { id: string; name: string };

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
        if (active) setPartners(items.filter(({ name }) => !/^onur/i.test(name.trimStart())));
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
      <div className={styles.partnerGlow} aria-hidden="true" />
      <header className={styles.partnerHeading}>
        <p className={styles.partnerBrand}><span />SHINEQR<span /></p>
        <h2 id="home-partners-title">İş Ortaklarımız</h2>
        <i aria-hidden="true" />
        <p>ShineQR ailesinin değerli iş ortakları</p>
      </header>
      <div className={styles.partnerContent}>
        {partners?.length ? (
          <div className={styles.partnerMarquee}>
            <div className={styles.partnerMarqueeTrack}>
              {[false, true].map((duplicate) => (
                <div className={styles.partnerMarqueeGroup} aria-hidden={duplicate || undefined} key={String(duplicate)}>
                  {partners.map((partner) => (
                    <span className={styles.partnerName} key={`${duplicate}-${partner.id}`}>
                      {partner.name}
                      <b aria-hidden="true" />
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <span className={styles.partnerStatus}>{partners === null ? "İş ortaklarımız yükleniyor…" : "Doğrulanmış iş ortaklarımız yakında burada."}</span>
        )}
      </div>
    </section>
  );
}
