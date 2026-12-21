"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CalendarDays, ChevronDown, MapPin } from "lucide-react";
import {
  invitationDateLabels,
  invitationRsvpUrl,
  invitationTextPresent,
  type DigitalInvitationContent,
} from "@/lib/digital-invitation";
import { themeKey, type InvitationTheme } from "./themes";
import { invitationCopyDefaults } from "@/lib/digital-invitation";
import { EngravedGallery, EngravedOpening, EngravedReply } from "./EngravedScenes";
import styles from "./invitation-engine.module.css";
import pocketStyles from "./invitation-pocket.module.css";

export function invitationWebUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

function invitationImageUrl(value: string) {
  return /^\/api\/covers\/[a-f0-9-]{36}$/i.test(value) ? value : invitationWebUrl(value);
}

function calendarLink(content: DigitalInvitationContent, couple: string) {
  if (!content.event_date || !content.event_time) return "";
  const start = new Date(`${content.event_date}T${content.event_time}:00+03:00`);
  if (!Number.isFinite(start.getTime())) return "";
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const format = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, "");
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE",
    text: [couple, content.event_type].filter(Boolean).join(" · "),
    dates: `${format(start)}/${format(end)}`,
    details: content.message,
    location: [content.venue, content.venue_address].filter(invitationTextPresent).join(", "),
    ctz: "Europe/Istanbul",
  })}`;
}

function Countdown({ date, time, detailed = false, title = invitationCopyDefaults.countdown_title }: { date: string; time: string; detailed?: boolean; title?: string }) {
  const [remaining, setRemaining] = useState<number | null>(null);
  useEffect(() => {
    const target = new Date(`${date}T${time}:00+03:00`).getTime();
    if (!date || !time || !Number.isFinite(target)) return;
    const update = () => setRemaining(Math.max(0, Math.ceil((target - Date.now()) / 1000)));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [date, time]);

  if (!remaining) return null;
  const minutes = detailed ? Math.floor(remaining / 60) : Math.ceil(remaining / 60);
  const values = [
    [Math.floor(minutes / 1440), "Gün"],
    [Math.floor((minutes % 1440) / 60), "Saat"],
    [minutes % 60, "Dakika"],
    ...(detailed ? [[remaining % 60, "Saniye"] as const] : []),
  ] as const;
  return (
    <Section title={title} chapter="countdown">
      <div className={styles.countdown}>
        {values.map(([value, unit]) => <div key={unit}><strong>{String(value).padStart(2, "0")}</strong><span>{unit}</span></div>)}
      </div>
      {detailed && <time dateTime={date}>{invitationDateLabels(date, time).dateLabel}</time>}
    </Section>
  );
}

function Section({ title, children, chapter }: { title: string; children: ReactNode; chapter?: string }) {
  return (
    <section className={styles.section} data-chapter={chapter}>
      <div data-invitation-reveal>
        <span className={styles.ornament} aria-hidden="true">◇</span>
        <h2>{title}</h2>
        {children}
      </div>
    </section>
  );
}

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return href ? <a className={styles.action} href={href} target="_blank" rel="noopener noreferrer">{children}</a> : null;
}

function Decoration({ className, crop }: {
  className: string;
  crop?: InvitationTheme["decor"]["top"];
}) {
  return crop && <div className={className} aria-hidden="true" style={{
    aspectRatio: crop.ratio,
    backgroundSize: `${crop.zoom}% auto`,
    backgroundPosition: `${crop.x}% ${crop.y}%`,
  }} />;
}

function Location({ title, date, time, venue, address, map, image }: {
  title: string; date: string; time: string; venue: string; address: string; map: string;
  image?: string;
}) {
  const labels = date ? invitationDateLabels(date, time) : null;
  return (
    <div className={styles.location}>
      <p className={styles.eyebrow}>{title}</p>
      {invitationTextPresent(venue) && <h3>{venue}</h3>}
      {labels && <p>{[labels.dateLabel, time && labels.timeLabel].filter(Boolean).join(" · ")}</p>}
      {invitationTextPresent(address) && <p>{address}</p>}
      {image && <img className={styles.eucalyptusVenue} src={image} alt={venue || "Etkinlik mekânı"} loading="lazy" />}
      <ExternalLink href={invitationWebUrl(map)}><MapPin size={15} aria-hidden="true" /> Yol Tarifi</ExternalLink>
    </div>
  );
}

const themeFonts = {
  serif: "var(--font-cormorant), Georgia, serif",
  sans: "var(--font-manrope), Arial, sans-serif",
  script: '"Segoe Script", "Brush Script MT", cursive',
};

export function InvitationEngine({ theme, content, preview = false, demo = false, scrollRoot = null }: {
  theme: InvitationTheme;
  content: DigitalInvitationContent;
  preview?: boolean;
  demo?: boolean;
  scrollRoot?: HTMLElement | null;
}) {
  const article = useRef<HTMLElement>(null);
  const gate = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLElement>(null);
  const [openingState, setOpeningState] = useState<"closed" | "opening" | "open">("closed");
  const open = openingState === "open" || (content.loading_style === "none" && !preview);
  const contentVisible = preview || open;
  const openingActive = !preview && content.loading_style !== "none";
  const motion = content.animation_intensity;
  const pearl = theme.cover === "pearl";
  const copy = content.invitation_copy;
  const pocketTheme = theme.cover === "pocket";
  const silverEdition = theme.design?.silverEdition === true;
  const eucalyptus = theme.design?.eucalyptusEdition === true;
  const eucalyptusOpening = eucalyptus && content.loading_style === "theme";
  const editorial = pearl || pocketTheme;
  const stackedNames = theme.cover === "ivory" || editorial;
  const engraved = theme.artwork?.direction === "engraving";

  useEffect(() => {
    if (!openingActive || open) return;
    const embeddedRoot = article.current?.closest<HTMLElement>("[data-invitation-scroll-root]");
    const root = scrollRoot || embeddedRoot;
    if (root) {
      const previous = {
        overflow: root.style.overflow,
        overscrollBehavior: root.style.overscrollBehavior,
        touchAction: root.style.touchAction,
      };
      root.style.overflow = "hidden";
      root.style.overscrollBehavior = "none";
      root.style.touchAction = "none";
      return () => {
        root.style.overflow = previous.overflow;
        root.style.overscrollBehavior = previous.overscrollBehavior;
        root.style.touchAction = previous.touchAction;
      };
    }

    const html = document.documentElement;
    const body = document.body;
    const previous = {
      htmlOverflow: html.style.overflow,
      bodyOverflow: body.style.overflow,
      bodyOverscrollBehavior: body.style.overscrollBehavior,
      bodyTouchAction: body.style.touchAction,
    };
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    body.style.touchAction = "none";
    return () => {
      html.style.overflow = previous.htmlOverflow;
      body.style.overflow = previous.bodyOverflow;
      body.style.overscrollBehavior = previous.bodyOverscrollBehavior;
      body.style.touchAction = previous.bodyTouchAction;
    };
  }, [open, openingActive, scrollRoot]);

  useEffect(() => {
    if (openingState !== "opening") return;
    let active = true;
    let cancelAnimation: (() => void) | undefined;
    const finish = () => {
      if (!active) return;
      setOpeningState("open");
      cover.current?.focus({ preventScroll: true });
    };
    const timeout = window.setTimeout(finish, silverEdition ? 4500 : editorial ? 4200 : 2800);
    if (motion === "reduced" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.clearTimeout(timeout);
      const frame = window.requestAnimationFrame(finish);
      return () => window.cancelAnimationFrame(frame);
    }
    void import("gsap").then(({ gsap }) => {
      if (!active || !gate.current) return;
      const card = gate.current.querySelector("[data-opening-card]");
      const timeline = gsap.timeline({ onComplete: finish });
      if (pearl) timeline.timeScale(.56);
      const flap = gate.current.querySelector("[data-fold-flap]");
      const seal = gate.current.querySelector("[data-fold-seal]");
      const letter = gate.current.querySelector("[data-fold-letter]");
      const pocket = gate.current.querySelector("[data-fold-pocket]");
      const caption = gate.current.querySelector("[data-fold-caption]");
      if (eucalyptusOpening && flap && letter && pocket && caption) {
        timeline
          .to(caption, { opacity: 0, duration: .25, ease: "sine.out" })
          .to(flap, { rotateX: 161, duration: .92, ease: "sine.inOut" }, .12)
          .set(flap, { zIndex: 0 }, .7)
          .to(letter, { yPercent: -65, duration: 1.1, ease: "power2.inOut" }, .74)
          .to(pocket, { yPercent: 16, duration: .7, ease: "sine.inOut" }, 1.1)
          .to(gate.current, { opacity: 0, duration: .58, ease: "sine.inOut" }, 1.89);
      } else if (pocketTheme && letter && pocket && card) {
        timeline
          .to(letter, { yPercent: silverEdition ? -26 : -43, duration: silverEdition ? 1.3 : 1.72, ease: "power2.inOut" })
          .to(pocket, { yPercent: silverEdition ? 56 : 18, duration: silverEdition ? 1.2 : 1, ease: "power2.inOut" }, silverEdition ? 1.05 : 1.35)
          .to(gate.current, { opacity: 0, duration: .85, ease: "sine.inOut" }, silverEdition ? 2.45 : 2.2);
      } else if (flap && seal && letter && pocket && caption && card) {
        timeline
          .to(seal, { scale: .84, rotate: -16, duration: .16, ease: "power2.in" })
          .to(seal, { x: pearl ? 100 : 0, y: pearl ? 95 : 54, rotate: 29, scale: .65, opacity: pearl ? .86 : 0, duration: .39 }, .16)
          .to(caption, { opacity: 0, duration: .25 }, .16)
          .to(flap, { rotateX: 165, duration: .66, ease: "power2.inOut" }, .26)
          .set(flap, { zIndex: 1 }, .61)
          .set(letter, { visibility: "visible" }, .61)
          .to(letter, { yPercent: pearl ? -35 : -47, rotate: pearl ? 0 : -2, scale: 1.04, duration: .73, ease: "power3.out" }, .63)
          .to(pocket, { yPercent: 9, duration: .52, ease: "power2.out" }, .81)
          .to(card, { yPercent: 12, scale: 1.06, opacity: 0, duration: .49, ease: "power2.inOut" }, 1.36)
          .to(gate.current, { opacity: 0, duration: .64, ease: "power2.inOut" }, 1.28);
      } else {
        const movement = theme.opening === "unfold"
          ? { rotateX: -38, yPercent: -36, scale: 1.08 }
          : theme.opening === "lift" ? { yPercent: -30, scale: 1.05 } : { scale: 1.14, yPercent: -6 };
        timeline.to(card, { ...movement, opacity: 0, duration: .85, ease: "power3.inOut" })
          .to(gate.current, { opacity: 0, duration: .45, ease: "power2.out" }, "-=.35");
      }
      cancelAnimation = () => timeline.kill();
    }).catch(finish);
    return () => {
      active = false;
      window.clearTimeout(timeout);
      cancelAnimation?.();
    };
  }, [motion, openingState, theme.opening, pearl, pocketTheme, editorial, silverEdition, eucalyptusOpening]);

  useEffect(() => {
    if (!open || theme.design?.reveal === "none" || motion === "reduced" || !article.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let active = true;
    let observer: IntersectionObserver | undefined;
    let mutations: MutationObserver | undefined;
    let revert: (() => void) | undefined;
    void import("gsap").then(({ gsap }) => {
      if (!active || !article.current) return;
      const root = article.current;
      const context = gsap.context(() => {}, root);
      const observed = new WeakSet<Element>();
      const variant = stackedNames ? 14 : theme.design?.reveal === "fade" ? 0 : theme.opening === "unfold" ? 30 : theme.opening === "dissolve" ? 16 : 22;
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer?.unobserve(entry.target);
          context.add(() => {
            const duration = motion === "cinematic" ? 1.15 : .8;
            if (engraved && !theme.design?.reveal) {
              const scene = entry.target.closest("[data-chapter]");
              const details = entry.target.querySelectorAll("h2, li, figure, fieldset");
              const sequence = gsap.timeline();
              if (scene) sequence.fromTo(scene, { "--art-offset": "27px" }, { "--art-offset": "0px", duration: 1.2, ease: "power2.out" }, 0);
              sequence.fromTo(entry.target, { opacity: .28, y: 34 }, { opacity: 1, y: 0, duration, ease: "power3.out", clearProps: "opacity,transform" }, 0);
              if (details.length) sequence.fromTo(details, { opacity: .35, y: 12 }, { opacity: 1, y: 0, duration: .55, stagger: .075, clearProps: "opacity,transform" }, .1);
            } else {
              gsap.fromTo(entry.target, { opacity: .36, y: variant }, { opacity: 1, y: 0, duration, ease: "power2.out", clearProps: "opacity,transform" });
            }
          });
        }
      }, { root: scrollRoot, threshold: .1 });
      const observe = () => {
        for (const target of root.querySelectorAll("[data-invitation-reveal]")) {
          if (observed.has(target)) continue;
          observed.add(target);
          observer?.observe(target);
        }
      };
      observe();
      mutations = new MutationObserver(observe);
      mutations.observe(root, { childList: true, subtree: true });
      if (!preview) context.add(() => {
        const title = gsap.timeline();
        const art = root.querySelector("[data-cover-art]");
        if (art) title.fromTo(art, { scale: 1.075, yPercent: 3 }, { scale: 1, yPercent: 0, duration: 1.8, ease: "power3.out", clearProps: "transform" }, 0);
        title.fromTo(root.querySelectorAll("[data-cover-text]"), { opacity: .15, y: 16 },
          { opacity: 1, y: 0, duration: .9, stagger: .11, ease: "power2.out", clearProps: "opacity,transform" }, .08);
      });
      revert = () => context.revert();
    }).catch(() => {});
    return () => {
      active = false;
      observer?.disconnect();
      mutations?.disconnect();
      revert?.();
    };
  }, [engraved, motion, open, preview, scrollRoot, theme.opening, theme.design?.reveal, stackedNames]);

  const couple = [content.bride_name, content.groom_name].filter(invitationTextPresent).join(" & ");
  const longNames = [content.bride_name, content.groom_name].some((name) => name.trim().length >= 22);
  const monogram = [content.bride_name, content.groom_name]
    .map((name) => Array.from(name.trim())[0]?.toLocaleUpperCase("tr-TR")).filter(Boolean).join(" ");
  const labels = content.event_date ? invitationDateLabels(content.event_date, content.event_time) : null;
  const dateParts = stackedNames && labels?.dateLabel.match(/^(\d+) (.+) (\d{4})$/);
  const calendar = calendarLink(content, couple);
  const family = [content.bride_family, content.groom_family];
  const timeline = content.timeline.filter(({ title, description }) => [title, description].some(invitationTextPresent));
  const menu = content.menu.filter(({ course, items }) => invitationTextPresent(course) || items.some(invitationTextPresent));
  const gallery = (demo && !content.gallery_images.length && theme.design?.sampleGallery
    ? theme.design.sampleGallery : content.gallery_images.map(invitationImageUrl).filter(Boolean)).slice(0, 20);
  const attending = invitationRsvpUrl(content, true);
  const music = invitationWebUrl(content.music_url);
  const venueImage = invitationImageUrl(content.venue_image ?? "") || (demo ? theme.design?.sampleVenue : undefined);
  const galleryDetails = demo && theme.artwork && gallery.length === 0
    ? [theme.artwork.landscape, theme.artwork.emboss, theme.source]
    : [];
  const displayFont = theme.design?.displayFont;
  const bodyFont = theme.design?.bodyFont;
  const coverFont = content.cover_font_style;
  const fontRules = [
    ["display", theme.design?.displayFontAsset],
    ["body", theme.design?.bodyFontAsset],
  ].flatMap(([role, asset]) => asset
    ? [`@font-face{font-family:invitation-${themeKey(theme)}-${role};src:url("${asset}") format("${asset.endsWith(".ttf") ? "truetype" : "woff2"}");font-weight:100 900;font-display:swap}`]
    : []);

  const [firstName, secondName] = content.cover_name_order === "groom-first"
    ? [content.groom_name, content.bride_name]
    : [content.bride_name, content.groom_name];
  const design = {
    "--display": theme.design?.displayFontAsset ? `invitation-${themeKey(theme)}-display, Georgia, serif` : displayFont && themeFonts[displayFont],
    "--body": theme.design?.bodyFontAsset ? `invitation-${themeKey(theme)}-body, Arial, sans-serif` : bodyFont && themeFonts[bodyFont],
    "--name-scale": theme.design?.nameScale,
    "--paper-texture": theme.design?.paperTexture && `url("${theme.design.paperTexture}")`,
    "--envelope-texture": theme.design?.envelopeTexture && `url("${theme.design.envelopeTexture}")`,
    "--seal-texture": theme.design?.sealTexture && `url("${theme.design.sealTexture}")`,
    "--paper-relief": theme.design?.relief && `url("${theme.design.relief}")`,
    "--top-motif": theme.design?.topMotif && `url("${theme.design.topMotif}")`,
    "--bottom-motif": theme.design?.bottomMotif && `url("${theme.design.bottomMotif}")`,
    "--paper": theme.paper, "--ink": theme.ink, "--accent": theme.accent, "--reference": `url("${theme.source}")`,
    "--motif-size": theme.decor.top ? `${theme.decor.top.zoom}% auto` : "0",
    "--motif-position": theme.decor.top ? `${theme.decor.top.x}% ${theme.decor.top.y}%` : "0 0",
    "--motif-ratio": theme.decor.top?.ratio ?? 1,
    "--engraving": theme.artwork ? `url("${theme.artwork.landscape}")` : undefined,
    "--emboss": theme.artwork ? `url("${theme.artwork.emboss}")` : undefined,
  } as CSSProperties;

  return (
    <article ref={article} className={pocketTheme ? `${styles.invitation} ${pocketStyles.pocketTheme}` : styles.invitation} data-cover={theme.cover} data-art-direction={theme.artwork?.direction} data-invitation-engine data-silver-edition={silverEdition || undefined} data-theme={themeKey(theme)} data-section-layout={theme.design?.sectionLayout}
      data-paper-texture={!!theme.design?.paperTexture} data-envelope-texture={!!theme.design?.envelopeTexture}
      data-name-scale={!!theme.design?.nameScale} data-footer-layout={theme.design?.footer} data-monogram-layout={theme.design?.monogram} style={design}>
      {fontRules.length > 0 && <style>{fontRules.join("\n")}</style>}
      <section ref={cover} className={styles.cover} tabIndex={-1} aria-label="Davetiye kapağı">
        <div className={styles.sheet} inert={!open && !preview}>
          {engraved && <div className={styles.coverArt} data-cover-art aria-hidden="true" />}
          <Decoration className={styles.decorTop} crop={theme.decor.top} />
          <Decoration className={styles.decorBottom} crop={theme.decor.bottom} />
          {!editorial && theme.design?.topMotif && <span className={styles.assetTop} aria-hidden="true" />}
          {!silverEdition && theme.design?.bottomMotif && <span className={styles.assetBottom} aria-hidden="true" />}
          <div className={styles.coverCopy} data-copy-position={content.cover_name_position}>
            {pearl && <span className={styles.pearlSprig} data-cover-text aria-hidden="true" />}
            <p className={styles.eyebrow} data-cover-text>{content.event_type} Daveti</p>
            {!stackedNames && !eucalyptus && <span className={styles.monogram} data-cover-text aria-hidden="true">{monogram}</span>}
            <h1 data-cover-text data-long-names={longNames} style={{
              fontFamily: coverFont && coverFont !== "theme" ? themeFonts[coverFont] : undefined,
              fontSize: content.cover_name_size
                ? `min(${content.cover_name_size}px, ${eucalyptus ? 10 : 14}cqi)`
                : undefined,
              color: content.cover_name_color || undefined,
            }}>
              <span>{firstName}</span>
              {!stackedNames && content.bride_name && content.groom_name && <i>&amp;</i>}
              <span>{secondName}</span>
            </h1>
            {invitationTextPresent(content.message) && <p className={styles.message} data-cover-text>{content.message}</p>}
            {theme.cover === "ivory" && content.show_families && family.some(invitationTextPresent) && (
              <div className={styles.ivoryFamilies} data-cover-text>
                {family.filter(invitationTextPresent).map((name, index) => <span key={index}>{name}</span>)}
              </div>
            )}
            <div className={styles.facts} data-cover-text>
              {labels && <time dateTime={content.event_date} className={pocketTheme ? pocketStyles.date : dateParts ? styles.ivoryDate : undefined}
                aria-label={dateParts ? labels.dateLabel : undefined}>
                {dateParts ? <><span>{dateParts[1]}</span><span>{dateParts[2]}<br />{" "}{dateParts[3]}</span></> : labels.dateLabel}
              </time>}
              {content.event_time && <span>{pearl && labels?.weekdayLabel ? `${labels.weekdayLabel} · ${labels.timeLabel}` : content.event_time}</span>}
              {invitationTextPresent(content.venue) && <strong>{content.venue}</strong>}
            </div>
            <ExternalLink href={calendar}><CalendarDays size={15} aria-hidden="true" /> Takvime Ekle</ExternalLink>
          </div>
        </div>
        {openingActive && !open && (
          <div ref={gate} className={styles.gate} data-invitation-opening>
            {eucalyptusOpening ? (
              <div className={styles.eucalyptusOpening} data-opening-card>
                <div className={styles.eucalyptusEnvelope} aria-hidden="true">
                  <div className={styles.eucalyptusLetter} data-fold-letter>
                    <strong>{couple}</strong>
                    {labels && <time dateTime={content.event_date}>{labels.dateLabel}</time>}
                  </div>
                  <div className={styles.eucalyptusPocket} data-fold-pocket />
                  <div className={styles.eucalyptusFlap} data-fold-flap>
                    <span className={styles.eucalyptusSignature} data-fold-caption>{couple || monogram}</span>
                  </div>
                </div>
                <div className={styles.eucalyptusControls}>
                  <button type="button" className={styles.action} disabled={openingState === "opening"}
                    onClick={() => setOpeningState("opening")} aria-label="Davetiyeyi aç">
                    {content.loading_message || "Davetiyeyi aç"}
                  </button>
                  <button type="button" className={styles.skip}
                    onClick={() => { setOpeningState("open"); cover.current?.focus({ preventScroll: true }); }}>Açılışı geç</button>
                </div>
              </div>
            ) : pocketTheme && content.loading_style === "theme" ? (
              <div className={pocketStyles.opening} data-opening-card>
                <div className={pocketStyles.letter} data-fold-letter aria-hidden="true">
                  <span>{firstName}</span><span>{secondName}</span>
                  {silverEdition && <><p className={pocketStyles.letterCopy}>{content.message}</p>
                    {dateParts && <time className={pocketStyles.letterDay} dateTime={content.event_date}><span>{dateParts[1]}</span>{dateParts[2]}</time>}</>}
                </div>
                <div className={pocketStyles.sleeve} data-fold-pocket>
                  <div className={pocketStyles.wreath} aria-hidden="true">
                    <span>{firstName}</span><span>{secondName}</span>
                    {silverEdition && labels && <time dateTime={content.event_date}>{labels.dateLabel}</time>}
                  </div>
                  <div className={pocketStyles.controls}>
                    <button type="button" onClick={() => setOpeningState("opening")}
                      disabled={openingState === "opening"} aria-label="Davetiyeyi aç">
                      {content.loading_message || "Açmak için dokun"}
                    </button>
                    <button type="button" onClick={() => { setOpeningState("open"); cover.current?.focus({ preventScroll: true }); }}>
                      Açılışı geç
                    </button>
                  </div>
                </div>
              </div>
            ) : (engraved || stackedNames) && content.loading_style === "theme" ? (
              <EngravedOpening
                sealDate={stackedNames && content.event_date ? `${content.event_date.slice(8, 10)}/${content.event_date.slice(5, 7)}` : undefined}
                showSprig={stackedNames} pearl={pearl} names={[firstName, secondName]} couple={couple} monogram={monogram} event={content.event_type} message={content.loading_message}
                busy={openingState === "opening"} onOpen={() => setOpeningState("opening")}
                onSkip={() => { setOpeningState("open"); cover.current?.focus({ preventScroll: true }); }} />
            ) : <div className={styles.envelope} data-opening-card data-minimal={content.loading_style === "minimal"}>
              {content.loading_style !== "minimal" && <Decoration className={styles.decorTop} crop={theme.decor.top} />}
              {content.loading_style !== "minimal" && <Decoration className={styles.decorBottom} crop={theme.decor.bottom} />}
              <span className={styles.eyebrow}>{content.event_type} Daveti</span>
              <span className={styles.seal} aria-hidden="true">{monogram || "◇"}</span>
              <p>{couple}</p>
              <button type="button" className={styles.action} disabled={openingState === "opening"} onClick={() => setOpeningState("opening")} aria-label="Davetiyeyi aç">
                {content.loading_message || "Davetiyeyi aç"} <ChevronDown size={16} aria-hidden="true" />
              </button>
              <button type="button" className={styles.skip} onClick={() => { setOpeningState("open"); cover.current?.focus(); }}>Açılışı geç</button>
            </div>}
          </div>
        )}
      </section>

      {contentVisible ? <>
      {content.show_countdown && <Countdown key={`${content.event_date} ${content.event_time}`} date={content.event_date} time={content.event_time} detailed={editorial || eucalyptus} title={eucalyptus ? copy?.countdown_title || "Buluşmaya doğru" : editorial ? copy?.countdown_title || undefined : undefined} />}
      {content.show_families && family.some(invitationTextPresent) && (
        <Section title={eucalyptus ? "Ailelerimizle birlikte" : "Ailelerimiz"} chapter="families">
          <div className={styles.families}>{family.map((name, index) => invitationTextPresent(name) && (
            <div key={index}><span className={styles.eyebrow}>{index === 0 ? "Gelin ailesi" : "Damat ailesi"}</span><p>{name}</p></div>
          ))}</div>
          {silverEdition && invitationTextPresent(content.message) && <p className={pocketStyles.familyNote}>{content.message}</p>}
        </Section>
      )}
      {([content.venue, content.venue_address].some(invitationTextPresent) || invitationWebUrl(content.map_url) || content.ceremony_date) && (
        <Section title={eucalyptus ? copy?.venue_title || "Buluşma yeri" : editorial ? copy?.venue_title || invitationCopyDefaults.venue_title : "Davet Yeri"} chapter="location">
          {editorial && venueImage && <img className={styles.pearlVenue} src={venueImage}
            alt={content.venue || "Etkinlik mekânı"} loading="lazy" />}
          {([content.venue, content.venue_address].some(invitationTextPresent) || invitationWebUrl(content.map_url)) && <Location title={content.event_type} date={content.event_date} time={content.event_time} venue={content.venue} address={content.venue_address} map={content.map_url} image={eucalyptus ? venueImage : undefined} />}
          {content.ceremony_date && <Location title={content.ceremony_title || "İkinci etkinlik"} date={content.ceremony_date} time={content.ceremony_time} venue={content.ceremony_venue} address={content.ceremony_address} map={content.ceremony_map_url} />}
        </Section>
      )}
      {timeline.length > 0 && <Section title={eucalyptus ? "Günün programı" : silverEdition ? "Etkinlik programı" : "Günün Akışı"} chapter="program"><ol className={styles.timeline}>{timeline.map((item, index) => <li key={index}><time>{item.time}</time><div><strong>{item.title}</strong>{invitationTextPresent(item.description) && <p>{item.description}</p>}</div></li>)}</ol></Section>}
      {menu.length > 0 && <Section title="Davet Menüsü" chapter="menu"><div className={styles.menu}>{menu.map((group, index) => <div key={index}>{group.course && <h3>{group.course}</h3>}{group.items.filter(invitationTextPresent).map((item, itemIndex) => <p key={itemIndex}>{item}</p>)}</div>)}</div></Section>}
      {content.show_story && [content.story_title, content.story_text].some(invitationTextPresent) && <Section title={content.story_title || "Hikâyemiz"} chapter="story"><p>{content.story_text}</p></Section>}
      {[content.dress_code_title, content.dress_code_note].some(invitationTextPresent) && <Section title="Kıyafet Kodu" chapter="dress"><h3>{content.dress_code_title}</h3><p>{content.dress_code_note}</p></Section>}
      {content.show_gallery && gallery.length > 0 && <Section title={eucalyptus ? "Fotoğraf albümü" : silverEdition ? "Birlikte" : "Bizden Kareler"} chapter="gallery">
        {engraved ? <EngravedGallery images={gallery} alt={`${couple} · Galeri fotoğrafı`} /> : <div className={styles.gallery}>{gallery.map((src, index) => <img key={`${src}-${index}`} src={src} loading="lazy" alt={`${couple} · Galeri fotoğrafı ${index + 1}`} />)}</div>}
      </Section>}
      {content.show_gallery && galleryDetails.length > 0 && <Section title="Davetiye Detayları" chapter="gallery"><EngravedGallery images={galleryDetails} alt="Davetiye malzeme ve desen detayı" detail /></Section>}
      {invitationTextPresent(content.special_note) && <Section title="Bir Not" chapter="note"><blockquote>{content.special_note}</blockquote></Section>}
      {(attending || ((engraved || editorial || eucalyptus) && demo)) && <Section title={eucalyptus ? copy?.reply_title || "Katılımınızı bildirir misiniz?" : editorial ? copy?.reply_title || invitationCopyDefaults.reply_title : "Katılım Bildirimi"} chapter="reply">
        {eucalyptus && copy?.reply_message && <p>{copy.reply_message}</p>}
        {engraved || editorial ? <EngravedReply content={content} minimal={editorial} /> : <div className={styles.linkGroup}>
          {eucalyptus && !attending ? <>
            <button className={styles.action} disabled type="button">{copy?.reply_action || "Katılacağım"}</button>
            <button className={styles.action} disabled type="button">Katılamayacağım</button>
          </> : <>
            <ExternalLink href={attending}>{eucalyptus && copy?.reply_action || "Katılacağım"}</ExternalLink>
            <ExternalLink href={invitationRsvpUrl(content, false)}>Katılamayacağım</ExternalLink>
          </>}
        </div>}
      </Section>}
      {music && <Section title="Müzik"><ExternalLink href={music}>Parçayı dinle</ExternalLink></Section>}
      <footer className={styles.footer} data-invitation-reveal>
        {pocketTheme ? <>
          {silverEdition ? <span className={pocketStyles.silverInitials} aria-hidden="true">
            {monogram.split(" ").filter(Boolean).map((letter, index) => <span key={index}>{letter}</span>)}
          </span> : <span className={pocketStyles.footerWreath} aria-hidden="true" />}
          {!silverEdition && <p className={styles.eyebrow}>{copy?.closing_message || invitationCopyDefaults.closing_message}</p>}
          <strong className={pocketStyles.footerNames}><span>{firstName}</span><span>{secondName}</span></strong>
          {silverEdition && <p className={styles.eyebrow}>{copy?.closing_message || invitationCopyDefaults.closing_message}</p>}
        </> : pearl ? <>
          <span className={styles.sprigMonogram} aria-hidden="true">{monogram.split(" ").filter(Boolean).map((initial, index) => <span key={index}>{initial}</span>)}</span>
          <p className={styles.eyebrow}>{copy?.closing_message || invitationCopyDefaults.closing_message}</p>
          <strong><span>{firstName}</span><small>ve</small><span>{secondName}</span></strong>
        </> : eucalyptus ? <>
          <p className={styles.eyebrow}>{copy?.closing_message || "Görüşmek üzere"}</p>
          <strong>{couple}</strong>
        </> : <><span className={styles.monogram} aria-hidden="true">{monogram}</span><strong>{couple}</strong></>}
        {labels && <time dateTime={content.event_date}>{pearl ? content.event_date.split("-").reverse().join(".") : labels.dateLabel}</time>}
        <span className={styles.eyebrow}>ShineQR</span>
      </footer>
      </> : null}
    </article>
  );
}
