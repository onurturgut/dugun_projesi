"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, ImageIcon, RotateCw, X } from "lucide-react";
import type { InvitationSharePreview } from "@/lib/server/invitation-share";
import styles from "./share-preview.module.css";

const channels = ["WhatsApp", "Telegram", "Open Graph"] as const;

export function SharePreview({ share, onClose, onCopy, onRegenerate, busy }: {
  share: InvitationSharePreview;
  onClose: () => void;
  onCopy: () => void;
  onRegenerate: () => void;
  busy: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [channel, setChannel] = useState<(typeof channels)[number]>("WhatsApp");
  const [failed, setFailed] = useState(false);
  const image = share.published ? new URL(share.image).pathname : share.image;
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  useEffect(() => setFailed(false), [image]);

  return (
    <dialog className={styles.dialog} ref={dialog} aria-labelledby="share-heading" onClose={onClose}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className={styles.content}>
        <header>
          <h2 id="share-heading">Bağlantı Paylaşım Önizlemesi</h2>
          <button type="button" aria-label="Önizlemeyi kapat" onClick={() => dialog.current?.close()}>
            <X size={20} />
          </button>
        </header>
        <div className={styles.channels} role="group" aria-label="Önizleme biçimi">
          {channels.map(item => (
            <button key={item} type="button" aria-pressed={channel === item} onClick={() => setChannel(item)}>
              {item}
            </button>
          ))}
        </div>
        <div className={styles.stage} data-channel={channel}>
          <div className={styles.preview}>
            {failed ? <p role="alert">Görsel yüklenemedi. Yeniden oluşturmayı deneyin.</p> : (
              <img src={image} alt={share.alt} width={share.width} height={share.height} onError={() => setFailed(true)} />
            )}
            {channel !== "Open Graph" && (
              <div className={styles.caption}>
                {channel === "Telegram" && <span>ShineQR</span>}
                <strong>{share.title}</strong>
                <p>{share.description}</p>
                {channel === "WhatsApp" && share.url && <span>{new URL(share.url).hostname}</span>}
              </div>
            )}
          </div>
        </div>
        <dl className={styles.details}>
          <dt>Paylaşım başlığı</dt><dd>{share.title}</dd>
          <dt>Paylaşım açıklaması</dt><dd>{share.description}</dd>
        </dl>
        {share.url ? <a href={share.url} target="_blank" rel="noreferrer">{share.url}</a>
          : <p>Bağlantı, davetiyeyi yayınladığınızda kullanılabilir.</p>}
        <footer>
          <button type="button" disabled={busy} onClick={onRegenerate}>
            <RotateCw size={16} /> {busy ? "Oluşturuluyor…" : "Görseli yeniden oluştur"}
          </button>
          <button type="button" disabled={!share.published} onClick={onCopy}>
            <Copy size={16} /> Bağlantıyı kopyala
          </button>
        </footer>
        <small><ImageIcon size={14} /> 1200 × 630 px · Uygulamalar önceki önizlemeyi bir süre gösterebilir.</small>
      </div>
    </dialog>
  );
}
