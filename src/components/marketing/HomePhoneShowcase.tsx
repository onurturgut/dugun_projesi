"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { digitalInvitationProducts, productSlug } from "@/lib/product-collections";
import { ArrowUpRight } from "lucide-react";
import styles from "./home-phone-showcase.module.css";

const phones = [
  digitalInvitationProducts[2],
  { image: "/design-concepts/fildisi-muhur-sunum-v1/wedding-upload-screen-concept.png", name: "Fildişi Mühür misafir yükleme ekranı" },
  digitalInvitationProducts[0],
  { image: "/design-concepts/gumus-zambak-sunum-v2/wedding-upload-screen-concept.png", name: "Gümüş Zambak misafir yükleme ekranı" },
  digitalInvitationProducts[1],
];

export function HomePhoneShowcase({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const container = root.current;
    if (!container) return;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add({
      desktop: "(min-width: 901px)",
      mobile: "(max-width: 900px)",
      reduced: "(prefers-reduced-motion: reduce)",
    }, ({ conditions }) => {
      if (conditions?.reduced) return;
      const devices = gsap.utils.toArray<HTMLElement>("[data-phone]", container);
      const copy = container.querySelector("[data-copy]");
      const gallery = container.querySelector("[data-gallery]");
      const spacing = conditions?.desktop ? 20 : 21;
      const timeline = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: {
          trigger: container,
          start: "top 64px",
          end: "bottom bottom",
          scrub: 0.45,
        },
      });
      timeline.to(copy, { y: -70, autoAlpha: 0, duration: 0.32 }, 0);
      timeline.to(gallery, { y: 0, autoAlpha: 1, duration: 0.35 }, 0.48);
      devices.forEach((device, index) => {
        const distance = Math.abs(index - 2);
        timeline.to(device, {
          left: `${50 + (index - 2) * spacing}%`,
          top: `${57 + distance * 4}%`,
          rotation: (index - 2) * 6,
          scale: (conditions?.desktop ? 1 : 0.85) - distance * 0.12,
          autoAlpha: 1,
          duration: 0.8,
        }, distance === 1 ? 0.2 : 0.06);
      });
    }, container);
    return () => media.revert();
  }, []);

  return (
    <div ref={root} className={styles.showcase}>
      <div id="telefonlar" className={styles.galleryAnchor} />
      <div className={styles.stage}>
        <div className={styles.copy} data-copy>{children}</div>
        <div className={styles.gallery} data-gallery>
          <h2>Davetiyeden albüme</h2>
          <p>Misafirleriniz davetinizi açar, QR kodu okutur ve anılarını paylaşır.</p>
          <Link href="/urunlerimiz">Tasarımları keşfet →</Link>
        </div>
        <div className={styles.phones} aria-hidden="true">
          {phones.map(({ image, name }, index) => (
            <div className={styles.phone} key={image} data-phone={index}>
              <div className={styles.device}>
                <Image src={image} alt={name} width={1322} height={1322}
                  sizes="(max-width: 560px) 85vw, (max-width: 900px) 65vw, 45vw"
                  priority={index === 2} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HomeInvitationGallery() {
  return (
    <section id="dijital-davetiyeler" className={`${styles.invitations} ${styles.digital}`} aria-labelledby="invitations-title">
      <div className={styles.intro}>
        <h2 id="invitations-title">Dijital <em>Davetiyeler</em></h2>
        <p>İsimlerinizi, tarihi ve davet metninizi ekleyin. Davetiyenizi tek bir bağlantıyla paylaşın, misafirleriniz etkinliği takvimlerine eklesin.</p>
      </div>
      <div className={styles.invitationGrid}>
        {digitalInvitationProducts.map(({ name, image, description }) => (
          <article key={name}>
            <Link href={`/urunlerimiz/dijital-davetiyeler/${productSlug(name)}`} aria-label={name}>
              <div className={styles.device}>
                <Image src={image} alt="" width={1322} height={1322}
                  sizes="(max-width: 760px) min(90vw, 480px), 582px" />
              </div>
              <div className={styles.caption}>
                <h3>{name} <ArrowUpRight size={20} aria-hidden="true" /></h3>
                <p>{description}</p>
              </div>
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
