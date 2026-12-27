"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "./home-steps.module.css";
import { invitationSteps } from "./invitation-steps";

const steps: { title: string; text: string; image: string; href?: string; action?: string }[] = [
  {
    title: "QR kodu okutun",
    text: "Misafirleriniz masadaki QR kodu telefonlarının kamerasıyla okutur.",
    image: "/marketing/qr-scan-wedding-cards.png",
  },
  {
    title: "Anılarınızı paylaşın",
    text: "Misafirleriniz uygulama indirmeden ve hesap açmadan fotoğraf, video ve mesaj gönderebilir.",
    image: "/marketing/upload-memory-couple.webp",
  },
  {
    title: "Albümünüzü keşfedin",
    text: "Paylaşılan anılar size özel albümde toplanır. Dilediğinizde görüntüleyebilir ve indirebilirsiniz.",
    image: "/marketing/album-gallery-card.webp",
  },
  ...invitationSteps,
];

export function HomeSteps() {
  const section = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const selected = useRef(false);

  useLayoutEffect(() => {
    const root = section.current;
    if (!root) return;
    // After a route change, the hero and the business gallery can shift the anchor.
    const frame = requestAnimationFrame(() => {
      if (window.location.hash === `#${root.id}`) root.scrollIntoView({ block: "start" });
    });
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      ScrollTrigger.create({
        trigger: root,
        start: "top 65%",
        end: "bottom 55%",
        onUpdate: ({ progress }) => {
          if (!selected.current)
            setActive(Math.min(steps.length - 1, Math.floor(progress * steps.length)));
        },
        onLeaveBack: () => {
          selected.current = false;
          setActive(0);
        },
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      media.revert();
    };
  }, []);

  return (
    <section ref={section} id="deneyim" aria-labelledby="steps-title" className={styles.steps}>
      <div className={styles.content}>
        <h2 id="steps-title">Nasıl çalışır?</h2>
        <ol>
          {steps.map((step, index) => (
            <li key={step.title}>
              <button type="button" aria-pressed={active === index} aria-controls="step-visual"
                onClick={() => {
                  selected.current = true;
                  setActive(index);
                }}>
                <span aria-hidden="true">0{index + 1}</span>
                <span>
                  {step.href && <span className={styles.label}>Tamamlayıcı ürün</span>}
                  {step.title}<small>{step.text}</small>
                </span>
              </button>
              {active === index && (
                <div className={styles.mobileVisual}>
                  <Image src={step.image} alt={step.title} fill sizes="90vw"
                    className={step.href ? styles.invitation : undefined} />
                </div>
              )}
              {active === index && step.href && (
                <Link className={styles.action} href={step.href}>{step.action} →</Link>
              )}
            </li>
          ))}
        </ol>
      </div>
      <div className={styles.visual} id="step-visual">
        {steps.map((step, index) => (
          <Image key={step.image} src={step.image} alt={step.title} fill
            className={step.href ? styles.invitation : undefined}
            sizes="(max-width: 760px) 90vw, 46vw" aria-hidden={active !== index} />
        ))}
      </div>
    </section>
  );
}
