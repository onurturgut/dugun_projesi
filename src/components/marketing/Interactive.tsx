"use client";

import Image from "next/image";
import { useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, Check, ChevronDown, Send, X } from "lucide-react";
import { api } from "@/lib/api";
import { contactInput, contactSubjects } from "@/lib/contact-message";
import { faqs, themes } from "./data";
import styles from "./marketing.module.css";

const homeCategories = [
  "Ivory Editorial",
  "Velvet Flow",
  "Botanical",
  "Modern Arch",
  "Aurora",
  "Champagne",
  "Retro Romance",
  "Mediterranean",
  "Cinematic",
  "Timeless",
] as const;

export function HomeThemeShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const theme = themes[activeIndex];

  return (
    <>
      <div className={styles.themeTabs} role="tablist" aria-label="Etkinlik temaları">
        {homeCategories.map((category, index) => (
          <button
            type="button"
            role="tab"
            aria-selected={activeIndex === index}
            className={activeIndex === index ? styles.themeTabActive : undefined}
            key={category}
            onClick={() => setActiveIndex(index)}
          >
            {category}
          </button>
        ))}
      </div>
      <div className={styles.homeThemeStage}>
        <button
          type="button"
          className={styles.themeProductCard}
          onClick={() => setPreviewOpen(true)}
          aria-label={`${theme.displayName} temasını önizle`}
        >
          <span className={styles.themeProductImage}>
            <Image src={theme.image} alt={`${theme.displayName} QR kartı`} fill sizes="(max-width: 760px) 76vw, 430px" />
          </span>
          <span className={styles.themeProductMeta}>
            <small>{homeCategories[activeIndex]}</small>
            <strong>{theme.displayName}</strong>
          </span>
        </button>
        <div className={styles.themePhone} aria-label={`${theme.displayName} mobil görünümü`}>
          <span className={styles.phoneSpeaker} aria-hidden="true" />
          <div className={styles.themePhoneScreen} style={{ backgroundColor: theme.primary }}>
            <Image
              src={theme.weddingImage}
              alt={`${theme.displayName} Wedding tasarımı`}
              fill
              sizes="300px"
            />
          </div>
        </div>
        <div className={styles.themeStageCopy}>
          <p className={styles.eyebrow}>EŞLEŞEN DENEYİM</p>
          <h3>Masadan ekrana aynı tasarım dili.</h3>
          <p>Fiziksel QR kartınız ve mobil karşılama deneyiminiz birlikte şekillenir.</p>
          <button type="button" onClick={() => setPreviewOpen(true)}>
            Büyük önizle <ArrowUpRight size={16} />
          </button>
        </div>
      </div>
      {previewOpen && (
        <div className={styles.modalBackdrop} role="presentation" onClick={() => setPreviewOpen(false)}>
          <div className={styles.premiumThemeModal} role="dialog" aria-modal="true" aria-label={`${theme.displayName} önizlemesi`} onClick={(event) => event.stopPropagation()}>
            <button type="button" className={styles.close} onClick={() => setPreviewOpen(false)} aria-label="Kapat"><X /></button>
            <div className={styles.premiumModalImage}>
              <Image src={theme.image} alt={`${theme.displayName} QR kartı`} fill sizes="90vw" />
            </div>
            <div>
              <p className={styles.eyebrow}>{homeCategories[activeIndex]}</p>
              <h2>{theme.displayName}</h2>
              <p>QR kartı ve mobil deneyim için seçilen premium ShineQR tasarımı.</p>
              <a className={styles.primary} href="/auth">Bu temayla başla</a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function ThemeGallery({ limit }: { limit?: number }) {
  const [selected, setSelected] = useState<(typeof themes)[number] | null>(
    null,
  );
  const shown = limit ? themes.slice(0, limit) : themes;
  return (
    <>
      <div className={styles.themeGrid}>
        {shown.map((theme) => (
          <button
            type="button"
            key={theme.id}
            className={styles.themeCard}
            onClick={() => setSelected(theme)}
          >
            <div className={styles.themeImage}>
              <Image
                src={theme.image}
                alt={`${theme.displayName} QR kartı`}
                fill
                sizes="(max-width: 700px) 47vw, 260px"
              />
            </div>
            <span>{theme.category}</span>
            <strong>{theme.displayName}</strong>
            <small>QR kartı ve yükleme ekranını incele</small>
          </button>
        ))}
      </div>
      {selected && (
        <div
          className={styles.modalBackdrop}
          role="presentation"
          onClick={() => setSelected(null)}
        >
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-label={`${selected.displayName} önizlemesi`}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className={styles.close}
              onClick={() => setSelected(null)}
              aria-label="Kapat"
            >
              <X />
            </button>
            <div className={styles.modalVisual}>
              <Image
                src={selected.image}
                alt={`${selected.displayName} mini QR kartı`}
                fill
                sizes="90vw"
              />
            </div>
            <div>
              <p className={styles.eyebrow}>{selected.category}</p>
              <h2>{selected.displayName}</h2>
              <p>
                Bu görünüm gerçek ShineQR kart tasarımıdır. Tema, QR kartı ile
                misafir yükleme deneyiminin renklerini birlikte taşır.
              </p>
              <a className={styles.primary} href="/auth">
                Bu temayla başla
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function FaqList({ limit }: { limit?: number }) {
  return (
    <div className={styles.faqList}>
      {(limit ? faqs.slice(0, limit) : faqs).map(([question, answer]) => (
        <details key={question}>
          <summary>
            {question}
            <ChevronDown size={19} />
          </summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  );
}

export function ContactForm() {
  const confirmation = useRef<HTMLDialogElement>(null);
  const requestId = useRef<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    const validation = contactInput.safeParse(fields);
    if (!validation.success) {
      const issue = validation.error.issues[0];
      setError(issue.message);
      form.querySelector<HTMLElement>(`[name="${issue.path[0]}"]`)?.focus();
      return;
    }
    setSending(true);
    setError("");
    try {
      requestId.current ??= crypto.randomUUID();
      await api("/contact", {
        method: "POST",
        body: JSON.stringify({ ...fields, id: requestId.current }),
      });
      requestId.current = null;
      form.reset();
      confirmation.current?.showModal();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "İletiniz gönderilemedi. Lütfen tekrar deneyin.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <form className={styles.contactForm} onSubmit={submit} onChange={() => {
        requestId.current = null;
        setError("");
      }}>
        <label>
          Ad soyad
          <input name="name" required minLength={2} maxLength={100} autoComplete="name" />
        </label>
        <label>
          E-posta
          <input name="email" type="email" required maxLength={254} autoComplete="email" />
        </label>
        <label>
          WhatsApp numarası
          <input name="phone" type="tel" required maxLength={32} autoComplete="tel" placeholder="05XX XXX XX XX" />
        </label>
        <label>
          Konu
          <select name="subject" defaultValue="" required>
            <option value="" disabled>Konu seçin</option>
            {contactSubjects.map((subject) => <option key={subject}>{subject}</option>)}
          </select>
        </label>
        <label className={styles.fullField}>
          Mesaj
          <textarea name="message" rows={6} maxLength={3000} required placeholder="Size nasıl yardımcı olabiliriz?" />
        </label>
        {error && <p className={styles.contactError} role="alert">{error}</p>}
        <button className={styles.primary} type="submit" disabled={sending}>
          {sending ? "Gönderiliyor…" : "Mesajı gönder"} <Send size={17} aria-hidden="true" />
        </button>
      </form>
      <dialog ref={confirmation} className={styles.success} aria-labelledby="contact-success"
        aria-describedby="contact-follow-up">
        <span><Check size={32} aria-hidden="true" /></span>
        <h2 id="contact-success">İletiniz gönderildi</h2>
        <p id="contact-follow-up">En kısa zamanda sizinle WhatsApp üzerinden iletişime geçilecektir.</p>
        <button className={styles.primary} type="button" onClick={() => confirmation.current?.close()}>
          Tamam
        </button>
      </dialog>
    </>
  );
}
