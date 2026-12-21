"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { invitationCopyDefaults, invitationRsvpUrl, type DigitalInvitationContent } from "@/lib/digital-invitation";
import styles from "./invitation-engine.module.css";

export function EngravedOpening({ couple, monogram, event, message, busy, onOpen, onSkip, sealDate, showSprig = false, pearl = false, names }: {
  couple: string;
  monogram: string;
  event: string;
  message: string;
  busy: boolean;
  onOpen: () => void;
  onSkip: () => void;
  sealDate?: string;
  showSprig?: boolean;
  pearl?: boolean;
  names?: readonly string[];
}) {
  return (
    <div className={styles.envelopeScene}>
      <div className={styles.envelopeBody} data-opening-card>
        <div className={styles.envelopeBack} aria-hidden="true" />
        <div className={styles.envelopeLetter} data-fold-letter aria-hidden="true">
          {pearl ? <>
            <span className={styles.pearlSprig} />
            <strong>{names?.map((name, index) => <span key={index}>{name}</span>)}</strong>
          </> : <><span>{event} Daveti</span><strong>{couple}</strong></>}
        </div>
        <div className={styles.envelopePocket} data-fold-pocket aria-hidden="true" />
        <div className={styles.envelopeFlap} data-fold-flap aria-hidden="true">
          {showSprig && <span className={styles.sprigMonogram}>{monogram}</span>}
        </div>
        <button className={styles.waxSeal} type="button" data-fold-seal onClick={onOpen} disabled={busy} aria-label="Davetiyeyi aç">
          {sealDate ? (
            <span className={styles.sealDate} aria-hidden="true">
              <span>{sealDate.slice(0, 2)}</span><span>{sealDate.slice(3)}</span>
            </span>
          ) : <span aria-hidden="true">{monogram || "◇"}</span>}
        </button>
      </div>
      <div className={styles.envelopeCaption} data-fold-caption>
        <p>{message || "Davetiyeyi aç"}</p>
        <button type="button" className={styles.skip} onClick={onSkip}>Açılışı geç <span aria-hidden="true">↘</span></button>
      </div>
    </div>
  );
}

export function EngravedGallery({ images, alt, detail = false }: {
  images: readonly string[];
  alt: string;
  detail?: boolean;
}) {
  const [position, setPosition] = useState(0);
  const index = Math.min(position, images.length - 1);
  return (
    <figure className={styles.engravedGallery}>
      <div className={styles.galleryWindow}>
        <div className={styles.galleryTrack} style={{ transform: `translateX(-${index * 100}%)` }}>
          {images.map((source, i) => (
            <img width={360} height={380} src={source} key={`${source}-${i}`} loading="lazy" alt={`${alt} ${i + 1}`} aria-hidden={i !== index} />
          ))}
        </div>
      </div>
      <figcaption className={styles.galleryNavigation}>
        <button type="button" className={styles.galleryArrow} aria-label="Önceki fotoğraf" disabled={index === 0} onClick={() => setPosition(index - 1)}><ArrowLeft size={17} aria-hidden="true" /></button>
        <span aria-live="polite">{detail && "Kâğıt ve baskı · "}{index + 1} / {images.length}</span>
        <button type="button" className={styles.galleryArrow} aria-label="Sonraki fotoğraf" disabled={index >= images.length - 1} onClick={() => setPosition(index + 1)}><ArrowRight size={17} aria-hidden="true" /></button>
      </figcaption>
    </figure>
  );
}

export function EngravedReply({ content, minimal = false }: { content: DigitalInvitationContent; minimal?: boolean }) {
  const [attending, setAttending] = useState<boolean | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const whatsapp = invitationRsvpUrl(content, attending === true);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (attending === null) return;
    if (!whatsapp) {
      setSubmitted(true);
      return;
    }
    const details = new FormData(event.currentTarget);
    const url = new URL(whatsapp);
    const additional = [
      `Ad soyad: ${details.get("guest")}`,
      attending ? `Kişi sayısı: ${details.get("count")}` : "",
      details.get("note") ? `Not: ${details.get("note")}` : "",
    ].filter(Boolean);
    url.searchParams.set("text", [url.searchParams.get("text"), ...additional].join("\n"));
    window.open(url.href, "_blank", "noopener,noreferrer");
  }

  return (
    <form className={styles.engravedReply} onSubmit={submit}>
      {minimal && <><p>{content.invitation_copy?.reply_message || invitationCopyDefaults.reply_message}</p><label>Adınız Soyadınız <input name="guest" autoComplete="name" required maxLength={100} /></label></>}
      <fieldset>
        <legend>Katılım durumunuz</legend>
        <div className={styles.replyChoices}>
          <label><input name="attendance" type="radio" required checked={attending === true} onChange={() => { setAttending(true); setSubmitted(false); }} /><span>Katılacağım</span></label>
          <label><input name="attendance" type="radio" required checked={attending === false} onChange={() => { setAttending(false); setSubmitted(false); }} /><span>Katılamayacağım</span></label>
        </div>
      </fieldset>
      {!minimal && <label>Ad soyad <input name="guest" autoComplete="name" required maxLength={100} /></label>}
      {!minimal && attending && <label>Kişi sayısı <input name="count" type="number" inputMode="numeric" min={1} max={10} defaultValue={1} required /></label>}
      {!minimal && <label>Not <textarea name="note" maxLength={320} rows={2} /></label>}
      <button className={styles.action} type="submit">{minimal ? content.invitation_copy?.reply_action || invitationCopyDefaults.reply_action : whatsapp ? "WhatsApp’ta devam et" : "Yanıtı önizle"}</button>
      {submitted ? <p role="status">Örnek yanıt gösterildi. Bilgi gönderilmedi.</p> : !whatsapp && <p>Örnek form</p>}
    </form>
  );
}
