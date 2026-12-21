"use client";

import Link from "next/link";
import { useState } from "react";
import type { DigitalInvitationContent } from "@/lib/digital-invitation";
import { InvitationEngine } from "./InvitationEngine";
import { invitationThemePreview, themeKey, type InvitationTheme } from "./themes";
import styles from "./invitation-engine.module.css";

type TextKey = Exclude<{
  [Key in keyof DigitalInvitationContent]-?: DigitalInvitationContent[Key] extends string | undefined
    ? string extends Exclude<DigitalInvitationContent[Key], undefined> ? Key : never
    : never;
}[keyof DigitalInvitationContent], undefined>;

type Field = readonly [TextKey, string, ("date" | "time" | "url" | "tel" | "textarea")?];

const groups: ReadonlyArray<{ title: string; fields: readonly Field[] }> = [
  { title: "Kapak ve çift bilgileri", fields: [
    ["bride_name", "Gelin adı"], ["groom_name", "Damat adı"], ["event_type", "Davet türü"],
    ["event_date", "Tarih", "date"], ["event_time", "Saat", "time"],
    ["venue", "Mekân adı"], ["message", "Davet metni", "textarea"],
  ] },
  { title: "Aileler ve davet yeri", fields: [
    ["bride_family", "Gelin ailesi (isteğe bağlı)"], ["groom_family", "Damat ailesi (isteğe bağlı)"],
    ["venue_address", "Mekân adresi (isteğe bağlı)"], ["map_url", "Yol tarifi bağlantısı (isteğe bağlı)", "url"],
  ] },
  { title: "İkinci etkinlik", fields: [
    ["ceremony_title", "İkinci etkinlik adı"], ["ceremony_date", "İkinci etkinlik tarihi", "date"],
    ["ceremony_time", "İkinci etkinlik saati", "time"], ["ceremony_venue", "İkinci etkinlik mekânı"],
    ["ceremony_address", "İkinci etkinlik adresi"], ["ceremony_map_url", "İkinci etkinlik yol tarifi", "url"],
  ] },
  { title: "Hikâye, kıyafet ve özel not", fields: [
    ["story_title", "Hikâye başlığı"], ["story_text", "Hikâye metni", "textarea"],
    ["dress_code_title", "Kıyafet kodu başlığı"], ["dress_code_note", "Kıyafet kodu notu", "textarea"],
    ["special_note", "Özel not", "textarea"],
  ] },
  { title: "Açılış, LCV ve müzik", fields: [
    ["loading_message", "Açılış düğmesi yazısı"], ["whatsapp_number", "WhatsApp numarası (isteğe bağlı)", "tel"],
    ["music_url", "Müzik bağlantısı (isteğe bağlı)", "url"],
  ] },
];

const visibility = [
  ["show_countdown", "Geri sayımı göster"], ["show_families", "Aileleri göster"],
  ["show_story", "Hikâyeyi göster"], ["show_gallery", "Galeriyi göster"],
] as const;

function parseRows(value: string) {
  return value.split("\n").map((line) => line.split("|").map((cell) => cell.trim())).filter((row) => row.some(Boolean));
}

export function InvitationStudio({ theme }: { theme: InvitationTheme }) {
  const [content, setContent] = useState(() => invitationThemePreview(theme));
  const [fullScreen, setFullScreen] = useState(false);
  const [scrollRoot, setScrollRoot] = useState<HTMLDivElement | null>(null);
  const [timeline, setTimeline] = useState(() => content.timeline.map(({ time, title, description }) => [time, title, description].join(" | ")).join("\n"));
  const [menu, setMenu] = useState(() => content.menu.map(({ course, items }) => [course, ...items].join(" | ")).join("\n"));
  const [gallery, setGallery] = useState("");
  const set = <K extends keyof DigitalInvitationContent>(key: K, value: DigitalInvitationContent[K]) =>
    setContent((current) => ({ ...current, [key]: value }));

  if (fullScreen) return (
    <main className={styles.guest}>
      <button className={styles.backToStudio} type="button" onClick={() => setFullScreen(false)}>Düzenlemeye dön</button>
      <InvitationEngine theme={theme} content={content} demo />
    </main>
  );

  return (
    <main className={styles.studio}>
      <header className={styles.studioHeader}>
        <Link className={styles.studioLink} href="/davetiye-onizleme">← Davetiye koleksiyonu</Link>
        <h1>{theme.name}</h1>
        <p>{theme.description}</p>
        <p className={styles.eyebrow}>Örnek davetiye · Değişiklikler bu oturumda önizlenir</p>
      </header>
      <div className={styles.studioGrid}>
        <form className={styles.controls} onSubmit={(event) => event.preventDefault()}>
          {groups.map(({ title, fields }, index) => (
            <details key={title} open={index === 0 || index === 1}>
              <summary>{title}</summary>
              <div className={styles.fields}>
                {fields.map(([key, label, type]) => (
                  <label key={key} className={type === "textarea" ? styles.wide : undefined}>
                    {label}
                    {type === "textarea"
                      ? <textarea aria-label={label} value={content[key]} onChange={(e) => set(key, e.target.value)} />
                      : <input type={type || "text"} value={content[key]} onChange={(e) => set(key, e.target.value)} />}
                  </label>
                ))}
              </div>
            </details>
          ))}
          <details>
            <summary>Program, menü ve galeri</summary>
            <div className={styles.fields}>
              <label className={styles.wide}>Program (her satır: saat | başlık | açıklama)
                <textarea aria-label="Program" value={timeline} onChange={({ target: { value } }) => {
                  setTimeline(value);
                  set("timeline", parseRows(value).slice(0, 12).map(([time = "", title = "", description = ""]) => ({ time, title, description })));
                }} />
              </label>
              <label className={styles.wide}>Menü (her satır: bölüm adı | yemek | yemek)
                <textarea aria-label="Menü" value={menu} onChange={({ target: { value } }) => {
                  setMenu(value);
                  set("menu", parseRows(value).slice(0, 10).map(([course = "", ...items]) => ({ course, items: items.slice(0, 12) })));
                }} />
              </label>
              <label className={styles.wide}>Galeri (her satıra bir görsel URL’si)
                <textarea aria-label="Galeri" value={gallery} onChange={({ target: { value } }) => {
                  setGallery(value);
                  set("gallery_images", value.split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 20));
                }} />
              </label>
            </div>
          </details>
          <details>
            <summary>Görünürlük ve hareket</summary>
            <div className={styles.fields}>
              {visibility.map(([key, label]) => (
                <label className={styles.toggle} key={key}><input type="checkbox" checked={content[key]} onChange={(e) => set(key, e.target.checked)} /> {label}</label>
              ))}
              <label>Açılış biçimi
                <select value={content.loading_style} onChange={(e) => set("loading_style", e.target.value as DigitalInvitationContent["loading_style"])}>
                  <option value="theme">Temaya özgü</option><option value="minimal">Sade</option><option value="none">Doğrudan kapak</option>
                </select>
              </label>
              <label>Animasyon yoğunluğu
                <select value={content.animation_intensity} onChange={(e) => set("animation_intensity", e.target.value as DigitalInvitationContent["animation_intensity"])}>
                  <option value="reduced">Azaltılmış</option><option value="rich">Dengeli</option><option value="cinematic">Sinematik</option>
                </select>
              </label>
            </div>
          </details>
          <details>
            <summary>Fiziksel referans</summary>
            <img className={styles.source} src={theme.source} loading="lazy" alt={`${theme.name} fiziksel kartı ve zarfı`} />
          </details>
        </form>
        <aside className={styles.previewPanel} aria-label="Canlı telefon önizlemesi">
          <div className={styles.previewLabel}>
            <span>Canlı telefon önizlemesi</span>
            <button type="button" className={styles.studioButton} onClick={() => setFullScreen(true)}>Tam ekranda aç</button>
          </div>
          <div className={styles.phone}>
            <div ref={setScrollRoot} className={styles.screen} tabIndex={0} aria-label="Davetiye önizlemesini kaydır">
              <InvitationEngine theme={theme} content={content} demo preview scrollRoot={scrollRoot} />
            </div>
          </div>
          <Link className={styles.studioLink} href={`/davetiye-onizleme?tema=${themeKey(theme)}`}>Davetiye editörü</Link>
          <Link className={styles.studioLink} href={`/davetiye-onizleme/${themeKey(theme)}?gorunum=misafir`}>Örnek misafir bağlantısı ↗</Link>
        </aside>
      </div>
    </main>
  );
}
