import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Instagram, Mail } from "lucide-react";
import { navigation } from "./data";
import styles from "./marketing.module.css";
import { ThemeToggle } from "./ThemeToggle";
import { MobileNavigation } from "./MobileNavigation";
import type { StaticImageData } from "next/image";
import { MarketingMotion } from "./MarketingMotion";

export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.site}>
      <header className={styles.header}>
        <Link href="/" className={styles.logo} aria-label="ShineQR ana sayfa">
          <Image
            src="/brand/shineqr-lockup.png"
            alt="ShineQR"
            width={210}
            height={72}
            priority
          />
        </Link>
        <nav className={styles.nav} aria-label="Ana menü">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
        <MobileNavigation />
        <ThemeToggle />
        <Link href="/auth" className={styles.headerCta}>
          Hemen başla <ArrowRight size={15} />
        </Link>
      </header>
      <MarketingMotion>{children}</MarketingMotion>
      <footer className={styles.footer}>
        <div>
          <Image
            src="/brand/shineqr-lockup.png"
            alt="ShineQR"
            width={180}
            height={62}
          />
          <p>Birlikte yaşanan anların dijital hatırası.</p>
        </div>
        <div className={styles.footerLinks}>
          <Link href="/urunlerimiz">Ürünler</Link>
          <Link href="/nasil-calisir">Nasıl çalışır?</Link>
          <Link href="/ozellikler">Özellikler</Link>
          <Link href="/kullanim-alanlari">Kullanım alanları</Link>
          <Link href="/isletmeler">İşletmeleri keşfet</Link>
          <Link href="/isletmeler-icin">İşletmeler için</Link>
          <Link href="/sss">Sık sorulan sorular</Link>
          <Link href="/iletisim">İletişim</Link>
          <Link href="/hukuki/kvkk-aydinlatma">KVKK</Link>
          <Link href="/hukuki/cerez-politikasi">Çerezler</Link>
        </div>
        <div className={styles.social}>
          <Mail size={18} />
          <Instagram size={18} />
        </div>
        <p className={styles.designCredit}>
          Bu site <a href="https://www.onurturgut.com/" target="_blank" rel="noopener noreferrer">Aisurix.web</a> tarafından tasarlanmıştır.
        </p>
      </footer>
    </div>
  );
}

export function PageHero({
  eyebrow,
  title,
  description,
  image = "/marketing/shineqr-wedding-hero-composition.png",
  hideVisual = false,
}: {
  eyebrow: string;
  title: string;
  description: string;
  image?: string | StaticImageData;
  hideVisual?: boolean;
}) {
  return (
    <section className={`${styles.pageHero} ${hideVisual ? styles.pageHeroTextOnly : ""}`}>
      <div>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1>{title}</h1>
        <p className={styles.lead}>{description}</p>
      </div>
      {!hideVisual ? <Image
        src={image}
        alt=""
        width={900}
        height={700}
        priority
        sizes="(max-width: 800px) 100vw, 48vw"
      /> : null}
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  text,
}: {
  eyebrow?: string;
  title: string;
  text?: string;
}) {
  return (
    <div className={styles.sectionHeading}>
      {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </div>
  );
}

export function CtaBand() {
  return (
    <section className={styles.ctaBand}>
      <p className={styles.eyebrow}>ŞİMDİ SIRA SİZDE</p>
      <h2>
        Bir gün geçer.
        <br />
        Anılar sizinle kalır.
      </h2>
      <div>
        <Link className={styles.primary} href="/auth">
          Hemen başla <ArrowRight size={18} />
        </Link>
        <Link className={styles.ghost} href="/iletisim">
          Bize ulaşın
        </Link>
      </div>
    </section>
  );
}
