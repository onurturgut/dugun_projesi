"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock3, MapPin, MessageCircle, Music2, Sparkles, Users } from "lucide-react";
import { invitationDateLabels, invitationRsvpUrl, invitationTextPresent, type DigitalInvitationContent } from "@/lib/digital-invitation";
import styles from "./AltinDamaskInvitation.module.css";

function initials(content: DigitalInvitationContent) {
  return [content.bride_name, content.groom_name].map((name) => name.trim().charAt(0).toLocaleUpperCase("tr-TR")).filter(Boolean).join("&");
}

function useCountdown(date: string, time: string) {
  const target = useMemo(() => new Date(`${date}T${time}:00+03:00`).getTime(), [date, time]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 60_000); return () => window.clearInterval(id); }, []);
  const distance = Number.isFinite(target) ? Math.max(0, target - now) : 0;
  return [["Gün", Math.floor(distance / 86_400_000)], ["Saat", Math.floor((distance / 3_600_000) % 24)], ["Dakika", Math.floor((distance / 60_000) % 60)], ["Saniye", 0]] as const;
}

function calendarUrl(content: DigitalInvitationContent) {
  if (!invitationTextPresent(content.event_date)) return "";
  const start = `${content.event_date.replaceAll("-", "")}T${content.event_time.replace(":", "") || "1900"}00`;
  const params = new URLSearchParams({ action: "TEMPLATE", text: `${content.bride_name} & ${content.groom_name} ${content.event_type}`.trim(), dates: `${start}/${start}`, details: content.message, location: [content.venue, content.venue_address].filter(invitationTextPresent).join(", ") });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function SectionHeading({ kicker, title }: { kicker: string; title: string }) {
  return <><span className={styles.kicker}>{kicker}</span><h2>{title}</h2><div className={styles.ornament} aria-hidden="true" /></>;
}

export function AltinDamaskInvitation({ content }: { content: DigitalInvitationContent }) {
  const firstName = content.cover_name_order === "groom-first" ? content.groom_name : content.bride_name;
  const secondName = content.cover_name_order === "groom-first" ? content.bride_name : content.groom_name;
  const coverFont = content.cover_font_style === "serif" ? 'Georgia, "Times New Roman", serif' : content.cover_font_style === "sans" ? 'Arial, sans-serif' : content.cover_font_style === "script" ? '"Brush Script MT", "Segoe Script", cursive' : undefined;
  const labels = invitationDateLabels(content.event_date, content.event_time);
  const ceremonyLabels = invitationTextPresent(content.ceremony_date) ? invitationDateLabels(content.ceremony_date, content.ceremony_time) : null;
  const countdown = useCountdown(content.event_date, content.event_time);
  const gallery = content.gallery_images.filter(invitationTextPresent);
  const timeline = content.timeline.filter((item) => [item.time, item.title, item.description].some(invitationTextPresent));
  const menu = content.menu.map((group) => ({ ...group, items: group.items.filter(invitationTextPresent) })).filter((group) => invitationTextPresent(group.course) || group.items.length);
  const attendingUrl = invitationRsvpUrl(content, true);
  const notAttendingUrl = invitationRsvpUrl(content, false);
  const hasVenue = [content.venue, content.venue_address, content.map_url].some(invitationTextPresent);
  const hasFamilies = [content.bride_family, content.groom_family].some(invitationTextPresent);
  const hasStory = [content.story_title, content.story_text].some(invitationTextPresent);
  const hasDressCode = [content.dress_code_title, content.dress_code_note].some(invitationTextPresent);

  return <article className={styles.theme}>
    <section className={styles.hero}>
      <img className={styles.background} src="/digital-invitation/altin-damask/invitation-background.png" alt="" />
      <div className={styles.brand}><strong>SHINEQR</strong><span>Dijital Davetiye</span></div>
      <div className={styles.heroCopy} style={{ inset: content.cover_name_position === "upper" ? "17% 7% 16%" : content.cover_name_position === "lower" ? "38% 7% 5.5%" : undefined }}>
        <span className={styles.monogram}>{initials(content)}</span>
        <h1 style={{ fontFamily: coverFont, fontSize: content.cover_name_size ? `${content.cover_name_size}px` : undefined, color: content.cover_name_color || undefined }}><b>{firstName}</b><span>&amp;</span><b>{secondName}</b></h1>
        {invitationTextPresent(content.message) ? <p className={styles.message}>{content.message}</p> : null}
        <div className={styles.facts}>
          {invitationTextPresent(content.event_date) ? <p><CalendarDays aria-hidden="true" /><strong>{labels.dateLabel}</strong></p> : null}
          {invitationTextPresent(content.event_time) ? <p><Clock3 aria-hidden="true" /><strong>{labels.timeLabel}</strong></p> : null}
          {invitationTextPresent(content.venue) ? <p><MapPin aria-hidden="true" /><strong>{content.venue}</strong></p> : null}
        </div>
        {content.show_gallery && gallery.length ? <div className={styles.galleryPreview}>{gallery.slice(0, 3).map((image, index) => <img key={`${image}-${index}`} src={image} alt={`${content.bride_name} ve ${content.groom_name} galeri görseli ${index + 1}`} />)}</div> : null}
        {calendarUrl(content) ? <a className={styles.primaryAction} href={calendarUrl(content)} target="_blank" rel="noreferrer"><CalendarDays aria-hidden="true" /> Takvime Ekle</a> : null}
      </div>
    </section>

    {content.show_countdown && invitationTextPresent(content.event_date) && invitationTextPresent(content.event_time) ? <section className={`${styles.section} ${styles.countdownSection}`}><SectionHeading kicker="Büyük Güne" title="Birlikte geri sayıyoruz" /><div className={styles.countdown}>{countdown.map(([label, value]) => <div key={label}><strong>{String(value).padStart(2, "0")}</strong><span>{label}</span></div>)}</div></section> : null}

    {content.show_families && hasFamilies ? <section className={styles.section}><SectionHeading kicker="Ailelerimiz" title="Sevgiyle ve mutlulukla" /><div className={styles.families}>{invitationTextPresent(content.bride_family) ? <article><Users aria-hidden="true" /><span>Gelin Ailesi</span><strong>{content.bride_family}</strong></article> : null}{invitationTextPresent(content.groom_family) ? <article><Users aria-hidden="true" /><span>Damat Ailesi</span><strong>{content.groom_family}</strong></article> : null}</div></section> : null}

    {hasVenue || ceremonyLabels ? <section className={`${styles.section} ${styles.venueSection}`}><SectionHeading kicker="Davet Yeri" title="Sizi aramızda görmek isteriz" /><div className={styles.eventGrid}>{hasVenue ? <article className={styles.eventCard}><MapPin aria-hidden="true" /><span>{content.event_type || "Davet"}</span>{invitationTextPresent(content.venue) ? <h3>{content.venue}</h3> : null}{invitationTextPresent(content.event_date) ? <time>{labels.dateLabel} · {labels.timeLabel}</time> : null}{invitationTextPresent(content.venue_address) ? <p>{content.venue_address}</p> : null}{invitationTextPresent(content.map_url) ? <a className={styles.secondaryAction} href={content.map_url} target="_blank" rel="noreferrer"><MapPin aria-hidden="true" /> Yol Tarifi</a> : null}</article> : null}{ceremonyLabels ? <article className={styles.eventCard}><CalendarDays aria-hidden="true" /><span>{content.ceremony_title || "Nikâh"}</span>{invitationTextPresent(content.ceremony_venue) ? <h3>{content.ceremony_venue}</h3> : null}<time>{ceremonyLabels.dateLabel} · {ceremonyLabels.timeLabel}</time>{invitationTextPresent(content.ceremony_address) ? <p>{content.ceremony_address}</p> : null}{invitationTextPresent(content.ceremony_map_url) ? <a className={styles.secondaryAction} href={content.ceremony_map_url} target="_blank" rel="noreferrer"><MapPin aria-hidden="true" /> Yol Tarifi</a> : null}</article> : null}</div></section> : null}

    {timeline.length ? <section className={styles.section}><SectionHeading kicker="Etkinlik Programı" title="Günün akışı" /><ol className={styles.timeline}>{timeline.map((item, index) => <li key={`${item.time}-${index}`}><time>{item.time}</time><span aria-hidden="true" /><div>{invitationTextPresent(item.title) ? <strong>{item.title}</strong> : null}{invitationTextPresent(item.description) ? <p>{item.description}</p> : null}</div></li>)}</ol></section> : null}

    {menu.length ? <section className={`${styles.section} ${styles.menuSection}`}><SectionHeading kicker="Davet Menüsü" title="Soframızdan seçmeler" /><div className={styles.menu}>{menu.map((group, index) => <article key={`${group.course}-${index}`}>{invitationTextPresent(group.course) ? <h3>{group.course}</h3> : null}{group.items.map((item, itemIndex) => <p key={`${item}-${itemIndex}`}>{item}</p>)}</article>)}</div></section> : null}

    {content.show_story && hasStory ? <section className={styles.section}><SectionHeading kicker="Hikâyemiz" title={content.story_title || "Bizim hikâyemiz"} />{invitationTextPresent(content.story_text) ? <p className={styles.story}>{content.story_text}</p> : null}</section> : null}

    {hasDressCode ? <section className={`${styles.section} ${styles.dressCode}`}><Sparkles aria-hidden="true" /><SectionHeading kicker="Kıyafet Kodu" title={content.dress_code_title || "Davet stili"} />{invitationTextPresent(content.dress_code_note) ? <p>{content.dress_code_note}</p> : null}<div className={styles.palette} aria-label="Altın Damask renk paleti"><span /><span /><span /><span /><span /></div></section> : null}

    {content.show_gallery && gallery.length ? <section className={styles.section}><SectionHeading kicker="Hatıralar" title="Bizden kareler" /><div className={styles.gallery}>{gallery.map((image, index) => <img key={`${image}-${index}`} src={image} alt={`${content.bride_name} ve ${content.groom_name} galeri görseli ${index + 1}`} />)}</div></section> : null}

    {invitationTextPresent(content.special_note) ? <section className={`${styles.section} ${styles.note}`}><Sparkles aria-hidden="true" /><SectionHeading kicker="Özel Not" title="Sizinle daha güzel" /><blockquote>“{content.special_note}”</blockquote></section> : null}

    {(attendingUrl || invitationTextPresent(content.music_url)) ? <section className={`${styles.section} ${styles.guide}`}><SectionHeading kicker="LCV" title="Bu günü birlikte kutlayalım" />{attendingUrl ? <div className={styles.rsvp}><MessageCircle aria-hidden="true" /><strong>Katılım durumunuzu paylaşın</strong><div><a href={attendingUrl} target="_blank" rel="noreferrer">Katılacağım</a><a href={notAttendingUrl} target="_blank" rel="noreferrer">Katılamayacağım</a></div></div> : null}{invitationTextPresent(content.music_url) ? <a className={styles.secondaryAction} href={content.music_url} target="_blank" rel="noreferrer"><Music2 aria-hidden="true" /> Şarkımızı Dinle</a> : null}</section> : null}

    <footer className={styles.footer}><span>{initials(content)}</span><strong>{content.bride_name} &amp; {content.groom_name}</strong>{invitationTextPresent(content.event_date) ? <time>{labels.dateLabel}</time> : null}<a href="https://www.shineqr.com/" target="_blank" rel="noreferrer">Made with ShineQR</a></footer>
  </article>;
}
