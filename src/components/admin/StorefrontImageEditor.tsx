"use client";

import Image from "next/image";
import { ImagePlus, LoaderCircle, Minus, Plus, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

type ImagePreset = {
  label: string;
  width: number;
  height: number;
  note: string;
};

async function croppedBlob(
  source: string,
  preset: ImagePreset,
  zoom: number,
  offsetX: number,
  offsetY: number,
) {
  const image = document.createElement("img");
  image.src = source;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = preset.width;
  canvas.height = preset.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Görsel düzenleyici başlatılamadı.");
  const coverScale = Math.max(preset.width / image.naturalWidth, preset.height / image.naturalHeight);
  const scale = coverScale * zoom;
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;
  const overflowX = Math.max(0, drawWidth - preset.width);
  const overflowY = Math.max(0, drawHeight - preset.height);
  const x = -overflowX * ((offsetX + 100) / 200);
  const y = -overflowY * ((offsetY + 100) / 200);
  context.drawImage(image, x, y, drawWidth, drawHeight);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", .86));
  if (!blob) throw new Error("Görsel hazırlanamadı.");
  return blob;
}

export function StorefrontImageEditor({
  preset,
  partnerId,
  value,
  onUploaded,
  buttonLabel = "Görsel yükle",
  draft = false,
}: {
  preset: ImagePreset;
  partnerId: string;
  value?: string;
  onUploaded: (url: string) => Promise<void> | void;
  buttonLabel?: string;
  draft?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState("");
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => { if (source) URL.revokeObjectURL(source); }, [source]);

  function select(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("JPG, PNG veya WebP seçin.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      toast.error("Görsel en fazla 15 MB olabilir.");
      return;
    }
    if (source) URL.revokeObjectURL(source);
    setSource(URL.createObjectURL(file));
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
  }

  async function upload() {
    if (!source || busy) return;
    setBusy(true);
    try {
      const blob = await croppedBlob(source, preset, zoom, offsetX, offsetY);
      const form = new FormData();
      form.append("file", blob, `${preset.label.toLowerCase().replaceAll(" ", "-")}.webp`);
      form.append("partner_id", partnerId);
      if (draft) form.append("draft_partner", "1");
      const response = await fetch("/api/admin/covers", { method: "POST", body: form });
      const result = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !result.url) throw new Error(result.error || "Görsel yüklenemedi.");
      await onUploaded(result.url);
      setSource("");
      toast.success(`${preset.label} hazırlandı ve yüklendi.`);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Görsel yüklenemedi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="storefront-image-editor">
      <div className="storefront-image-editor-copy">
        <strong>{preset.label}</strong>
        <span>{preset.width} × {preset.height} px · {preset.note}</span>
      </div>
      {value ? <div className="storefront-image-current" style={{ aspectRatio: `${preset.width}/${preset.height}` }}><Image src={value} alt="" fill unoptimized sizes="320px" /></div> : null}
      <input ref={input} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { select(event.target.files?.[0]); event.target.value = ""; }} />
      <button type="button" className="admin-button storefront-image-select" onClick={() => input.current?.click()}><ImagePlus size={16} /> {buttonLabel}</button>
      {source ? <div className="storefront-crop-dialog" role="dialog" aria-modal="true" aria-label={`${preset.label} kırpma alanı`}>
        <div className="storefront-crop-card">
          <header><div><strong>{preset.label} düzenle</strong><span>Çerçeve içinde sürükleme yerine konum kaydırıcılarını kullanın.</span></div><button type="button" onClick={() => setSource("")} aria-label="Düzenleyiciyi kapat"><X /></button></header>
          <div className="storefront-crop-stage" style={{ aspectRatio: `${preset.width}/${preset.height}` }}><img src={source} alt="Kırpma önizlemesi" style={{ transform: `translate(${offsetX / 2}%, ${offsetY / 2}%) scale(${zoom})` }} /></div>
          <div className="storefront-crop-controls">
            <label><span><Minus size={14} /> Yakınlaştır <Plus size={14} /></span><input type="range" min="1" max="2.5" step="0.01" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label>
            <label><span>Yatay konum</span><input type="range" min="-100" max="100" value={offsetX} onChange={(event) => setOffsetX(Number(event.target.value))} /></label>
            <label><span>Dikey konum</span><input type="range" min="-100" max="100" value={offsetY} onChange={(event) => setOffsetY(Number(event.target.value))} /></label>
          </div>
          <footer className="storefront-crop-actions">
            <span>Çıktı: WebP · {preset.width} × {preset.height} px</span>
            <button
              type="button"
              className="admin-button primary storefront-crop-upload"
              disabled={busy}
              aria-label={`${preset.label} görselini kırp ve yükle`}
              onClick={() => void upload()}
            >
              {busy ? <LoaderCircle className="animate-spin" size={16} /> : <Upload size={16} />}
              {busy ? "Kırpılıyor ve yükleniyor…" : "Kırp ve yükle"}
            </button>
          </footer>
        </div>
      </div> : null}
    </div>
  );
}

export const storefrontImagePresets = {
  logo: { label: "İşletme logosu", width: 512, height: 512, note: "Kare, şeffaf veya açık zemin önerilir" },
  gallery: { label: "Kapak / galeri görseli", width: 1200, height: 675, note: "16:9, yatay fotoğraf önerilir" },
  product: { label: "Ürün / hizmet kartı", width: 1200, height: 625, note: "Kart oranı 1.92:1" },
} satisfies Record<string, ImagePreset>;
