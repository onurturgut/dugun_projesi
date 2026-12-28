"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import QRCode from "qrcode";
import { ArrowLeft, Check, CircleHelp, Copy, ExternalLink, Eye, ImagePlus, Images, Layers3, LoaderCircle, Maximize2, MessageCircle, Minimize2, Plus, RotateCcw, Send, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { prepareAdminImage } from "@/components/admin/CoverUpload";
import { InvitationRenderer } from "@/components/invitation/InvitationRenderer";
import { invitationThemeCatalog as digitalInvitationThemes, invitationThemePreview, resolveInvitationTheme, themeKey } from "@/components/invitation/engine/themes";
import type { InvitationTheme } from "@/components/invitation/engine/themes";
import { defaultDigitalInvitationContent, digitalInvitationAccessEnabled, invitationCopyDefaults, pendingInvitationDraftKey, type CustomerInvitationDraft, type DigitalInvitationContent, type InvitationEditorSection } from "@/lib/digital-invitation";
import type { Wedding } from "@/lib/models";
import { api, ApiError } from "@/lib/api";
import { DIGITAL_INVITATION_PRICE_CENTS } from "@/lib/product-collections";
import { invitationShareUrl } from "@/lib/invitation-url";
import type { InvitationSharePreview } from "@/lib/server/invitation-share";
import { SharePreview } from "./SharePreview";
import { Ellipsis, MapPin, X } from "lucide-react";
import styles from "./invitation-editor.module.css";

type InvitationRecord = NonNullable<Wedding["digital_invitation"]> & { share?: InvitationSharePreview };
type StudioView = "catalog" | "studio";
const sections = [
  ["cover", "Kapak"], ["families", "Aile"], ["location", "Konum"],
  ["program", "Etkinlik Programı"], ["menu", "Menü"], ["rsvp", "LCV"],
  ["gallery", "Galeri"], ["more", "Diğer"],
] as const;
const invitationPrice = new Intl.NumberFormat("tr-TR", {
  style: "currency", currency: "TRY", maximumFractionDigits: 0,
}).format(DIGITAL_INVITATION_PRICE_CENTS / 100);

export function DigitalInvitationEditor({ demo = false, demoTheme = null, customerDraft, onClose }: {
  demo?: boolean;
  demoTheme?: InvitationTheme | null;
  customerDraft?: CustomerInvitationDraft;
  onClose?: () => void;
} = {}) {
  const params = useParams<{ id?: string }>();
  const id = params.id || "local-preview";
  const queryClient = useQueryClient();
  const invitation = useQuery({ queryKey: ["digital-invitation", id], queryFn: () => api<InvitationRecord | null>(`/admin/weddings/${id}/digital-invitation`), enabled: !demo });
  const wedding = useQuery({ queryKey: ["wedding", id], queryFn: () => api<Wedding>(`/admin/weddings/${id}`), enabled: !demo });
  const canEdit = !demo && digitalInvitationAccessEnabled(wedding.data || {});
  const [form, setForm] = useState<DigitalInvitationContent>(
    customerDraft ? { ...defaultDigitalInvitationContent, ...customerDraft.content } : defaultDigitalInvitationContent,
  );
  const [view, setView] = useState<StudioView>(customerDraft ? "studio" : "catalog");
  const [previewTheme, setPreviewTheme] = useState<DigitalInvitationContent["theme_id"] | null>(null);
  const [section, setSection] = useState<InvitationEditorSection>(customerDraft?.section ?? "cover");
  const [mobile, setMobile] = useState(false);
  const [framed, setFramed] = useState(false);
  const sheet = useRef<HTMLDialogElement>(null);
  const dragStart = useRef<number | null>(null);
  const actionsMenu = useRef<HTMLDetailsElement>(null);
  const tabs = useRef<HTMLElement>(null);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "dirty" | "error">("saved");
  const [busy, setBusy] = useState(false);
  const customerDraftId = useRef<string | null>(customerDraft?.id ?? null);
  const [error, setError] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [galleryUploading, setGalleryUploading] = useState(false);
  const galleryInput = useRef<HTMLInputElement>(null);
  const previewStage = useRef<HTMLElement>(null);
  const initialized = useRef(Boolean(customerDraft));
  const editVersion = useRef(0);
  const latestForm = useRef(form);
  const [previewFullscreen, setPreviewFullscreen] = useState(false);
  const [previewScale, setPreviewScale] = useState(0.493);
  const [showHowTo, setShowHowTo] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const previewScroll = useRef<HTMLDivElement>(null);
  const previewContent = useRef<HTMLDivElement>(null);
  latestForm.current = form;

  useEffect(() => {
    const media = window.matchMedia("(max-width: 820px)");
    const sync = () => {
      if (!media.matches) sheet.current?.close();
      setMobile(media.matches);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!mobile || !customerDraft) return;
    const panel = sheet.current;
    if (panel && !panel.open) panel.showModal();
    tabs.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [mobile, customerDraft]);

  useEffect(() => {
    const viewport = window.visualViewport;
    const panel = sheet.current;
    if (!mobile || !viewport || !panel) return;
    const resize = () => {
      panel.style.setProperty("--available-height", `${viewport.height}px`);
      panel.style.bottom = `${Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)}px`;
      const field = document.activeElement;
      if (field instanceof HTMLElement && panel.contains(field))
        field.scrollIntoView({ block: "nearest" });
    };
    resize();
    viewport.addEventListener("resize", resize);
    viewport.addEventListener("scroll", resize);
    return () => {
      viewport.removeEventListener("resize", resize);
      viewport.removeEventListener("scroll", resize);
    };
  }, [mobile, view]);

  useEffect(() => {
    const syncFullscreenState = () => setPreviewFullscreen(document.fullscreenElement === previewStage.current);
    document.addEventListener("fullscreenchange", syncFullscreenState);
    return () => document.removeEventListener("fullscreenchange", syncFullscreenState);
  }, []);

  useEffect(() => {
    const viewport = previewScroll.current;
    if (!viewport) return;
    const resize = () => setPreviewScale(mobile && !framed ? 1 : Math.min(1, viewport.clientWidth / 430));
    const observer = new ResizeObserver(resize);
    observer.observe(viewport);
    resize();
    return () => observer.disconnect();
  }, [view, mobile, framed]);

  useEffect(() => {
    const scaledContent = previewContent.current;
    const invitation = scaledContent?.firstElementChild;
    if (!scaledContent || !invitation) return;

    const syncScaledHeight = () => {
      scaledContent.style.height = `${Math.ceil((invitation as HTMLElement).scrollHeight * previewScale)}px`;
    };
    syncScaledHeight();
    const resizeObserver = new ResizeObserver(syncScaledHeight);
    resizeObserver.observe(invitation);
    const mutationObserver = new MutationObserver(syncScaledHeight);
    mutationObserver.observe(invitation, { childList: true, subtree: true, attributes: true, characterData: true });
    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [demoTheme, form, previewScale, replayKey, view]);

  async function togglePreviewFullscreen() {
    try {
      if (document.fullscreenElement === previewStage.current) await document.exitFullscreen();
      else await previewStage.current?.requestFullscreen();
    } catch {
      toast.error("Tam ekran görünümü açılamadı.");
    }
  }

  useEffect(() => {
    if (initialized.current || invitation.isLoading || wedding.isLoading) return;
    if (demo) {
      setForm(demoTheme && (demoTheme.cover === "pearl" || demoTheme.cover === "pocket" || demoTheme.id === "eko-40303") ? invitationThemePreview(demoTheme) : {
        ...defaultDigitalInvitationContent,
        bride_name: "Zeynep",
        groom_name: "Emir",
        event_date: "2027-06-19",
        event_time: "19:00",
        venue: "Günbatımı Bahçesi",
        venue_address: "İstanbul",
      });
      setView("studio");
      initialized.current = true;
      return;
    }
    const event = wedding.data;
    const stored = invitation.data;
    setForm(stored?.content ? { ...defaultDigitalInvitationContent, ...stored.content } : {
      ...defaultDigitalInvitationContent,
      bride_name: event?.bride_name || "Gelin",
      groom_name: event?.groom_name || "Damat",
      event_type: event?.event_type || "Düğün",
      event_date: stored?.event_date || event?.wedding_date || defaultDigitalInvitationContent.event_date,
      event_time: stored?.event_time || defaultDigitalInvitationContent.event_time,
      venue: stored?.venue || "",
      map_url: stored?.map_url || "",
      message: stored?.message || event?.hero_message || defaultDigitalInvitationContent.message,
    });
    setView(!canEdit || stored?.content ? "studio" : "catalog");
    initialized.current = true;
  }, [canEdit, demo, demoTheme, invitation.data, invitation.isLoading, wedding.data, wedding.isLoading]);

  const persist = useCallback(async (content: DigitalInvitationContent, quiet = false) => {
    if (!canEdit) return false;
    const version = editVersion.current;
    setSaveState("saving");
    setError("");
    try {
      const saved = await api<InvitationRecord>(`/admin/weddings/${id}/digital-invitation`, { method: "PUT", body: JSON.stringify(content) });
      queryClient.setQueryData(["digital-invitation", id], saved);
      setSaveState(editVersion.current === version ? "saved" : "dirty");
      if (!quiet) toast.success("Dijital davetiye taslağı kaydedildi.");
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Taslak kaydedilemedi.");
      setSaveState("error");
      return false;
    }
  }, [canEdit, id, queryClient]);

  useEffect(() => {
    if (!canEdit || !initialized.current || saveState !== "dirty") return;
    const timer = window.setTimeout(() => void persist(latestForm.current, true), 900);
    return () => window.clearTimeout(timer);
  }, [canEdit, form, persist, saveState]);

  const update = <K extends keyof DigitalInvitationContent>(key: K, value: DigitalInvitationContent[K]) => {
    if (!canEdit && !demo) return;
    editVersion.current += 1;
    setForm((current) => ({ ...current, [key]: value }));
    setSaveState("dirty");
  };

  async function saveCustomerDraft(checkout = false) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      customerDraftId.current ||= window.crypto.randomUUID();
      const payload = {
        id: customerDraftId.current,
        section,
        expected_updated_at: customerDraft?.updated_at,
        content: demoTheme
          ? { ...latestForm.current, theme_id: themeKey(demoTheme) }
          : latestForm.current,
      };
      try {
        await api("/admin/invitation-drafts", { method: "PUT", body: JSON.stringify(payload) });
        window.location.assign(checkout ? `/checkout?invitationDraft=${payload.id}` : "/admin/drafts");
      } catch (reason) {
        if (!(reason instanceof ApiError) || reason.status !== 401) throw reason;
        window.sessionStorage.setItem(pendingInvitationDraftKey, JSON.stringify(payload));
        const destination = checkout ? "/admin/drafts?resume=1&checkout=1" : "/admin/drafts?resume=1";
        window.location.assign(`/auth?returnTo=${encodeURIComponent(destination)}`);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Davetiye taslağı kaydedilemedi.");
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    if (demo) return saveCustomerDraft();
    if (!canEdit) return;
    setBusy(true);
    setError("");
    try {
      if (saveState !== "saved" && !(await persist(latestForm.current, true))) return;
      const published = await api<InvitationRecord>(`/admin/weddings/${id}/digital-invitation/publish`, { method: "POST", body: "{}" });
      queryClient.setQueryData(["digital-invitation", id], published);
      await queryClient.invalidateQueries({ queryKey: ["wedding", id] });
      toast.success("Dijital davetiye yayınlandı.", {
        description: wedding.data ? invitationShareUrl({ ...wedding.data, digital_invitation: published }) : undefined,
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Davetiye yayınlanamadı.");
    } finally { setBusy(false); }
  }

  const stateLabel = !canEdit ? "Önizleme modu" : saveState === "saving" ? "Kaydediliyor…" : saveState === "dirty" ? "Değişiklikler bekliyor" : saveState === "error" ? "Kaydedilemedi" : invitation.data?.has_unpublished_changes ? "Yayınlanmamış değişiklik var" : "Tüm değişiklikler kaydedildi";
  const isPublished = invitation.data?.status === "published";
  const publicUrl = wedding.data && isPublished
    ? invitationShareUrl({ ...wedding.data, digital_invitation: invitation.data ?? undefined })
    : "";
  const whatsappUrl = publicUrl ? `https://wa.me/?text=${encodeURIComponent(`Dijital davetiyemizi sizinle paylaşmak istiyoruz:\n\n${publicUrl}`)}` : "";
  const purchaseWhatsappUrl = `https://wa.me/905512314736?text=${encodeURIComponent(
    `Merhaba, ${wedding.data?.title || "organizasyonum"} için Dijital Davetiye ek ürününü satın almak istiyorum. Organizasyon kodu: ${id}`,
  )}`;
  const shell = (children: React.ReactNode) => demo ? children : <AdminShell>{children}</AdminShell>;

  useEffect(() => {
    if (!isPublished || !publicUrl) { setQrDataUrl(""); return; }
    let active = true;
    QRCode.toDataURL(publicUrl, { width: 320, margin: 2, errorCorrectionLevel: "M", color: { dark: "#251f1b", light: "#fffaf5" } })
      .then((value) => { if (active) setQrDataUrl(value); })
      .catch(() => { if (active) setQrDataUrl(""); });
    return () => { active = false; };
  }, [isPublished, publicUrl]);

  async function copyPublicUrl() {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      toast.success("Davetiye bağlantısı panoya kopyalandı.");
    } catch {
      toast.error("Bağlantı kopyalanamadı. Adresi elle seçip kopyalayın.");
    }
  }

  async function openShare() {
    if (!isPublished && (!invitation.data?.share || saveState !== "saved")) {
      if (!(await persist(latestForm.current, true))) return;
    }
    setShowShare(true);
  }

  async function regenerateShare() {
    setRegenerating(true);
    try {
      const updated = await api<InvitationRecord>(`/admin/weddings/${id}/digital-invitation/share`, {
        method: "POST", body: "{}",
      });
      queryClient.setQueryData(["digital-invitation", id], updated);
      toast.success("Paylaşım görseli yenilendi.");
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Görsel oluşturulamadı.");
    } finally {
      setRegenerating(false);
    }
  }

  async function uploadGalleryImages(files: File[]) {
    if (!canEdit || !files.length || galleryUploading) return;
    const available = 20 - (wedding.data?.cover_images?.length || 0);
    if (available <= 0) {
      toast.error("Davetiye galerisine en fazla 20 görsel eklenebilir.");
      return;
    }
    setGalleryUploading(true);
    setError("");
    let gallery = [...latestForm.current.gallery_images];
    try {
      for (const file of files.slice(0, available)) {
        const blob = await prepareAdminImage(file);
        const body = new FormData();
        body.append("file", blob, "davetiye-galeri.webp");
        body.append("event_id", id);
        const upload = await fetch("/api/admin/covers", { method: "POST", body });
        const uploaded = await upload.json();
        if (!upload.ok)
          throw new Error(uploaded.error || "Görsel yüklenemedi.");
        const attached = await api<{ cover_images: string[] }>(
          `/admin/weddings/${id}/digital-invitation/gallery`,
          { method: "POST", body: JSON.stringify({ image_url: uploaded.url }) },
        );
        queryClient.setQueryData<Wedding>(["wedding", id], (current) =>
          current ? { ...current, cover_images: attached.cover_images } : current,
        );
        gallery = [
          ...gallery.filter((image) => image !== uploaded.url),
          uploaded.url,
        ].slice(0, 20);
        editVersion.current += 1;
        setForm((current) => ({ ...current, gallery_images: gallery }));
        setSaveState("dirty");
      }
      toast.success("Görsel yüklendi ve davetiye galerisine eklendi.");
    } catch (reason) {
      const message =
        reason instanceof Error ? reason.message : "Görsel yüklenemedi.";
      setError(message);
      toast.error(message);
    } finally {
      setGalleryUploading(false);
    }
  }

  async function chooseTheme(themeId: DigitalInvitationContent["theme_id"]) {
    if (!canEdit) return;
    const next = { ...latestForm.current, theme_id: themeId };
    editVersion.current += 1;
    setForm(next);
    setPreviewTheme(null);
    setView("studio");
    setSaveState("dirty");
    await persist(next, true);
  }

  if (view === "catalog") {
    const inspectedTheme = digitalInvitationThemes.find((theme) => theme.id === previewTheme);
    const previewContent = inspectedTheme ? { ...form, theme_id: inspectedTheme.id } : form;
    return shell(<div className={styles.catalogPage}>
      <header className={styles.catalogHero}><div><span>DİJİTAL DAVETİYE KOLEKSİYONU</span><h1>Hikâyenize uygun temayı seçin</h1><p>Temayı canlı inceleyin, organizasyonunuza bağlayın ve içerikleri profesyonel stüdyoda düzenleyin.</p></div>{invitation.data?.content ? <button type="button" className="admin-button" onClick={() => setView("studio")}><ArrowLeft size={16} /> Stüdyoya dön</button> : null}</header>
      <div className={styles.catalogFilters}><button type="button" aria-pressed="true">Tümü</button><button type="button">Romantik</button><button type="button">Botanik</button><button type="button">Animasyonlu</button><span>{digitalInvitationThemes.length} premium tema</span></div>
      <section className={styles.themeGrid} aria-label="Dijital davetiye temaları">{digitalInvitationThemes.map((theme) => <article className={styles.catalogCard} key={theme.id}>
        <button type="button" className={styles.catalogVisual} onClick={() => setPreviewTheme(theme.id)} aria-label={`${theme.name} temasını önizle`}><img src={theme.image} alt={`${theme.name} dijital davetiye teması`} /><span><Eye size={16} /> Canlı önizle</span></button>
        <div className={styles.catalogBody}><small>{theme.category}</small><h2>{theme.name}</h2><p>{theme.description}</p><div className={styles.featureChips}>{theme.features.map((feature) => <span key={feature}>{feature}</span>)}</div>{canEdit ? <button type="button" className="admin-button primary" onClick={() => void chooseTheme(theme.id)}>Bu temayı seç</button> : <a className="admin-button primary" href={purchaseWhatsappUrl} target="_blank" rel="noreferrer"><MessageCircle size={15} /> Satın almak için iletişime geç</a>}</div>
      </article>)}</section>
      {inspectedTheme ? <div className={styles.themeModal} role="dialog" aria-modal="true" aria-label={`${inspectedTheme.name} tema önizlemesi`}><button className={styles.modalBackdrop} type="button" onClick={() => setPreviewTheme(null)} aria-label="Önizlemeyi kapat" /><div className={styles.modalContent}><header><div><small>{inspectedTheme.category}</small><h2>{inspectedTheme.name}</h2></div><button type="button" onClick={() => setPreviewTheme(null)}>Kapat</button></header><div className={styles.modalPreview}><div className={styles.catalogPhone}><InvitationRenderer content={previewContent} preview /></div><aside><p>{inspectedTheme.description}</p>{inspectedTheme.features.map((feature) => <span key={feature}><Check size={14} /> {feature}</span>)}{canEdit ? <button type="button" className="admin-button primary" onClick={() => void chooseTheme(inspectedTheme.id)}>Bu temayla devam et</button> : <a className="admin-button primary" href={purchaseWhatsappUrl} target="_blank" rel="noreferrer"><MessageCircle size={15} /> WhatsApp’tan iletişime geç</a>}</aside></div></div></div> : null}
    </div>);
  }

  const currentTheme = demoTheme ?? resolveInvitationTheme(form.theme_id);
  const hasEditorialOptions = currentTheme?.cover === "pearl" || currentTheme?.cover === "pocket"
    || currentTheme?.design?.eucalyptusEdition === true;

  const selectSection = (next: InvitationEditorSection) => {
    setSection(next);
    if (mobile) {
      const panel = sheet.current;
      if (panel && !panel.open) panel.showModal();
      panel?.querySelector<HTMLElement>("[data-sheet-close]")?.focus();
      panel?.querySelector<HTMLElement>("[data-form-scroll]")?.scrollTo(0, 0);
      tabs.current?.querySelectorAll("button")[sections.findIndex(([key]) => key === next)]
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    const terms: Record<InvitationEditorSection,string[]> = { cover: [], families: ["Aile"], location: ["Davet Yeri", "Mekân", "Buluşma yeri"], program: ["Program", "Akışı"], menu: ["Menü"], rsvp: ["LCV", "Katılım"], gallery: ["Galeri", "Hatıralar", "kareler", "Fotoğraf albümü"], more: ["Hikâyemiz", "Özel Not", "Kıyafet"] };
    window.setTimeout(() => {
      const root = previewScroll.current;
      if (!root) return;
      const target = next === "cover" ? root.querySelector("section") : Array.from(root.querySelectorAll("section, footer")).find((node) => terms[next].some((term) => (node.textContent || "").includes(term)));
      if (target) {
        const offset = target.getBoundingClientRect().top - root.getBoundingClientRect().top;
        root.scrollTo({ top: root.scrollTop + offset, behavior: "smooth" });
      }
    }, 30);
  };

  const sectionIndex = sections.findIndex(([value]) => value === section);
  const visibilityKey = section === "families" ? "show_families" : section === "gallery" ? "show_gallery" : null;
  const navigation = (
    <nav ref={tabs} className={styles.tabs} aria-label="Davetiye bölümleri">
      {sections.map(([value, label]) => (
        <button type="button" key={value} aria-selected={section === value}
          aria-haspopup={mobile ? "dialog" : undefined} onClick={() => selectSection(value)}>
          {label}
        </button>
      ))}
    </nav>
  );
  const toolbarTools = <>
    {canEdit && <button className={styles.toolButton} type="button" disabled={busy || saveState === "saving"}
      aria-label="Bağlantı Paylaşım Önizlemesi" title="Bağlantı Paylaşım Önizlemesi" onClick={() => void openShare()}>
      <Images size={16} /><span>{mobile ? "Bağlantı Paylaşım Önizlemesi" : "Paylaşım"}</span>
    </button>}
    <button className={styles.toolButton} type="button" onClick={() => setShowHowTo(true)}><CircleHelp size={16} /><span>Nasıl kullanılır?</span></button>
    <button className={styles.toolButton} type="button" onClick={() => selectSection("more")}><Layers3 size={16} /><span>Bölümler</span></button>
    <button className={styles.toolButton} type="button" onClick={() => { if (previewScroll.current) previewScroll.current.scrollTop = 0; setReplayKey((value) => value + 1); }}><RotateCcw size={16} /><span>Açılışı oynat</span></button>
  </>;

  const controls = (
    <fieldset disabled={!canEdit && !demo} className={styles.lockedControls}><div className={styles.form} data-form-scroll>
          {section === "cover" ? <>
            <EditorHeading eyebrow="01 · Kapak" title="İlk izlenimi düzenleyin" description="Değişiklikler telefon önizlemesine anında yansır." />
            <div className={styles.grid2}><EditorField label="Gelin adı" value={form.bride_name} onChange={(v) => update("bride_name", v)} /><EditorField label="Damat adı" value={form.groom_name} onChange={(v) => update("groom_name", v)} /></div>
            <EditorField label="Etkinlik türü" value={form.event_type} onChange={(v) => update("event_type", v)} />
            <EditorField label="Davet cümlesi" textarea value={form.message} onChange={(v) => update("message", v)} maxLength={500} />
            <div className={styles.grid2}><EditorField label="Tarih" type="date" value={form.event_date} onChange={(v) => update("event_date", v)} /><EditorField label="Saat" type="time" value={form.event_time} onChange={(v) => update("event_time", v)} /></div>
            <fieldset className={styles.coverSettings}><legend>Kapak tipografisi</legend>
              <label className={styles.field}><span>İsim sıralaması</span><select value={form.cover_name_order || "bride-first"} onChange={(event) => update("cover_name_order", event.target.value as NonNullable<DigitalInvitationContent["cover_name_order"]>)}><option value="bride-first">Gelin · Damat</option><option value="groom-first">Damat · Gelin</option></select></label>
              <label className={styles.field}><span>Metin konumu</span><select value={form.cover_name_position || "center"} onChange={(event) => update("cover_name_position", event.target.value as NonNullable<DigitalInvitationContent["cover_name_position"]>)}><option value="upper">Üst</option><option value="center">Orta</option><option value="lower">Alt</option></select></label>
              <label className={styles.field}><span>Yazı karakteri</span><select value={form.cover_font_style || "theme"} onChange={(event) => update("cover_font_style", event.target.value as NonNullable<DigitalInvitationContent["cover_font_style"]>)}><option value="theme">Tema yazısı</option><option value="serif">Klasik serif</option><option value="script">El yazısı</option><option value="sans">Sade sans serif</option></select></label>
              <label className={styles.field}><span>İsim boyutu · {form.cover_name_size || 48}px</span><input type="range" min="28" max="72" step="1" value={form.cover_name_size || 48} onChange={(event) => update("cover_name_size", Number(event.target.value))} /></label>
              <label className={styles.field}><span>İsim rengi</span><div className={styles.colorControl}><input aria-label="Kapak isim rengi" type="color" value={form.cover_name_color || "#9e5268"} onChange={(event) => update("cover_name_color", event.target.value)} /><button type="button" onClick={() => update("cover_name_color", "")}>Tema rengine dön</button></div></label>
            </fieldset>
          </> : null}
          {section === "families" ? <><EditorHeading eyebrow="02 · Aile" title="Aile bilgileri" description="İsteğe bağlı bilgiler davetiyede ayrı gösterilir." /><EditorField label="Gelin ailesi" value={form.bride_family} onChange={(v) => update("bride_family", v)} /><EditorField label="Damat ailesi" value={form.groom_family} onChange={(v) => update("groom_family", v)} />{!mobile && <EditorToggle label="Aile bölümünü göster" checked={form.show_families} onChange={(v) => update("show_families", v)} />}</> : null}
          {section === "location" ? <><EditorHeading eyebrow="03 · Konum" title="Etkinlik ve adres" description="Ana ve ikinci etkinliğin buluşma noktalarını yönetin." />{hasEditorialOptions && (
            <label className={styles.field}><span>Mekân görseli</span>
              <select value={form.venue_image || ""} onChange={(event) => update("venue_image", event.target.value)}>
                <option value="">{demo ? "Örnek mekân görseli" : "Görsel seçilmedi"}</option>
                {(wedding.data?.cover_images ?? []).map((image, index) => <option key={image} value={image}>Organizasyon fotoğrafı {index + 1}</option>)}
              </select>
            </label>
          )}<EditorField label="Mekân adı" value={form.venue} onChange={(v) => update("venue", v)} /><EditorField label="Açık adres" textarea value={form.venue_address} onChange={(v) => update("venue_address", v)} />{mobile && <a className={styles.mapSearch} target="_blank" rel="noreferrer"
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([form.venue, form.venue_address].filter(Boolean).join(", "))}`}>
            <MapPin size={16} /> Haritada ara
          </a>}<EditorField label="Harita bağlantısı" type="url" value={form.map_url} onChange={(v) => update("map_url", v)} placeholder="https://maps.google.com/…" /><EditorHeading eyebrow="İkinci etkinlik" title="Nikâh veya ek buluşma" description="Tarih girildiğinde ikinci etkinlik davetiyeye eklenir." /><EditorField label="Etkinlik başlığı" value={form.ceremony_title} onChange={(v) => update("ceremony_title", v)} placeholder="Nikâh" /><div className={styles.grid2}><EditorField label="Tarih" type="date" value={form.ceremony_date} onChange={(v) => update("ceremony_date", v)} /><EditorField label="Saat" type="time" value={form.ceremony_time} onChange={(v) => update("ceremony_time", v)} /></div><EditorField label="Mekân adı" value={form.ceremony_venue} onChange={(v) => update("ceremony_venue", v)} /><EditorField label="Açık adres" textarea value={form.ceremony_address} onChange={(v) => update("ceremony_address", v)} /><EditorField label="Harita bağlantısı" type="url" value={form.ceremony_map_url} onChange={(v) => update("ceremony_map_url", v)} /></> : null}
          {section === "program" ? <><EditorHeading eyebrow="04 · Program" title="Etkinlik akışı" description="Davetlilere saat sırasıyla gösterilir." />{form.timeline.map((item,index) => <div className={styles.repeatCard} key={index}><button type="button" aria-label="Program satırını sil" onClick={() => update("timeline", form.timeline.filter((_,i) => i !== index))}><Trash2 size={15} /></button><div className={styles.grid2}><EditorField label="Saat" type="time" value={item.time} onChange={(v) => update("timeline", form.timeline.map((x,i) => i === index ? {...x,time:v} : x))} /><EditorField label="Başlık" value={item.title} onChange={(v) => update("timeline", form.timeline.map((x,i) => i === index ? {...x,title:v} : x))} /></div><EditorField label="Açıklama" value={item.description} onChange={(v) => update("timeline", form.timeline.map((x,i) => i === index ? {...x,description:v} : x))} /></div>)}<button type="button" className={styles.addButton} onClick={() => update("timeline", [...form.timeline,{time:"19:00",title:"Yeni aşama",description:""}])}><Plus size={15} /> Program satırı ekle</button></> : null}
          {section === "menu" ? <><EditorHeading eyebrow="05 · Menü" title="Davet menüsü" description="Boş satırlar yayındaki davetiyede görünmez." />{form.menu.map((group,index) => <div className={styles.repeatCard} key={index}><button type="button" aria-label="Menü grubunu sil" onClick={() => update("menu", form.menu.filter((_,i) => i !== index))}><Trash2 size={15} /></button><EditorField label="Menü başlığı" value={group.course} onChange={(v) => update("menu", form.menu.map((x,i) => i === index ? {...x,course:v} : x))} /><EditorField label="Ürünler (her satıra bir ürün)" textarea value={group.items.join("\n")} onChange={(v) => update("menu", form.menu.map((x,i) => i === index ? {...x,items:v.split("\n").filter(Boolean)} : x))} /></div>)}<button type="button" className={styles.addButton} onClick={() => update("menu", [...form.menu,{course:"Yeni bölüm",items:[]}])}><Plus size={15} /> Menü bölümü ekle</button></> : null}
          {section === "rsvp" ? <><EditorHeading eyebrow="06 · LCV" title="Yanıt ve müzik" description="LCV numara girildiğinde görünür." /><EditorField label="WhatsApp numarası" type="tel" value={form.whatsapp_number} onChange={(v) => update("whatsapp_number", v)} placeholder="905551112233" /><EditorField label="Müzik bağlantısı" type="url" value={form.music_url} onChange={(v) => update("music_url", v)} placeholder="https://…" /></> : null}
          {section === "gallery" ? <><EditorHeading eyebrow="07 · Galeri" title="Organizasyon fotoğrafları" description="Yalnızca bu organizasyona ait görseller kullanılabilir." /><input ref={galleryInput} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(event) => { const files = Array.from(event.target.files || []); event.target.value = ""; void uploadGalleryImages(files); }} /><button type="button" className={styles.galleryUpload} disabled={galleryUploading || (wedding.data?.cover_images?.length || 0) >= 20} onClick={() => galleryInput.current?.click()}>{galleryUploading ? <LoaderCircle size={19} className="animate-spin" /> : <ImagePlus size={19} />}<span><strong>{galleryUploading ? "Görseller yükleniyor…" : "Galeriden görsel yükle"}</strong><small>JPG, PNG veya WebP · En fazla 20 görsel</small></span></button>{wedding.data?.cover_images?.length ? <div className={styles.mediaPicker}>{wedding.data.cover_images.map((image) => { const selected = form.gallery_images.includes(image); return <button type="button" key={image} aria-pressed={selected} onClick={() => update("gallery_images", selected ? form.gallery_images.filter((item) => item !== image) : [...form.gallery_images, image].slice(0,20))}><img src={image} alt="Organizasyon galeri adayı" />{selected ? <span><Check size={14} /> Seçildi</span> : <span>Galeriye ekle</span>}</button>; })}</div> : <div className={styles.emptyMedia}><Images size={24} /><strong>Henüz organizasyon fotoğrafı yok</strong><p>Organizasyon medyasına yüklenen fotoğraflar burada seçilebilir.</p></div>}{!mobile && <EditorToggle label="Fotoğraf galerisini göster" checked={form.show_gallery} onChange={(v) => update("show_gallery", v)} />}</> : null}
          {section === "more" ? <>{hasEditorialOptions && <>
            <EditorHeading title="Tema metinleri" eyebrow="Bölümler" description="Geri sayım, mekân ve kapanış metinlerini düzenleyin." />
            {([
              ["countdown_title", "Geri sayım başlığı", 100],
              ["venue_title", "Mekân başlığı", 100],
              ["reply_title", "LCV başlığı", 100],
              ["reply_message", "LCV mesajı", 250],
              ["reply_action", "LCV düğmesi", 60],
              ["closing_message", "Kapanış mesajı", 100],
            ] as const).map(([key, label, limit]) => (
              <EditorField key={key} label={label} maxLength={limit}
                value={form.invitation_copy?.[key] ?? invitationCopyDefaults[key]}
                onChange={(value) => update("invitation_copy", { ...form.invitation_copy, [key]: value })} />
            ))}
          </>}<EditorHeading eyebrow="08 · Diğer" title="Hikâye ve bölüm yönetimi" description="İhtiyacınız olmayan bölümleri kapatabilirsiniz." /><EditorField label="Hikâye başlığı" value={form.story_title} onChange={(v) => update("story_title", v)} /><EditorField label="Hikâye metni" textarea value={form.story_text} onChange={(v) => update("story_text", v)} maxLength={1200} /><EditorToggle label="Hikâyeyi göster" checked={form.show_story} onChange={(v) => update("show_story", v)} /><EditorField label="Kıyafet kodu başlığı" value={form.dress_code_title} onChange={(v) => update("dress_code_title", v)} /><EditorField label="Kıyafet kodu açıklaması" value={form.dress_code_note} onChange={(v) => update("dress_code_note", v)} /><EditorField label="Özel not" textarea value={form.special_note} onChange={(v) => update("special_note", v)} maxLength={600} /><div className={styles.toggleList}><EditorToggle label="Geri sayım" checked={form.show_countdown} onChange={(v) => update("show_countdown", v)} /><EditorToggle label="Aile bilgileri" checked={form.show_families} onChange={(v) => update("show_families", v)} /><EditorToggle label="Galeri" checked={form.show_gallery} onChange={(v) => update("show_gallery", v)} /></div><EditorHeading eyebrow="Açılış" title="Açılış animasyonu" description="Üst araç çubuğundan tekrar oynatabilirsiniz." /><label className={styles.field}><span>Açılış ekranı</span><select value={form.loading_style} onChange={(event) => update("loading_style", event.target.value as DigitalInvitationContent["loading_style"])}><option value="theme">Tema açılışı</option><option value="minimal">Sade açılış</option><option value="none">Açılışı gösterme</option></select></label><EditorField label="Açılış mesajı" value={form.loading_message} onChange={(v) => update("loading_message", v)} /><label className={styles.field}><span>Animasyon yoğunluğu</span><select value={form.animation_intensity} onChange={(event) => update("animation_intensity", event.target.value as DigitalInvitationContent["animation_intensity"])}><option value="reduced">Azaltılmış</option><option value="rich">Zengin</option><option value="cinematic">Sinematik</option></select></label></> : null}
    </div></fieldset>
  );

  return shell(<div className={styles.studioShell} data-invitation-studio data-dev={process.env.NODE_ENV === "development"}>
    {showShare && invitation.data?.share && (
      <SharePreview share={invitation.data.share} onClose={() => setShowShare(false)}
        onCopy={copyPublicUrl} onRegenerate={regenerateShare} busy={regenerating} />
    )}
    <header className={styles.topbar}>
      <div className={styles.toolbarStart}>
        {onClose ? (
          <button type="button" className={styles.iconButton} onClick={onClose} aria-label="Ürün detayına dön">
            <ArrowLeft size={18} />
          </button>
        ) : (
          <a className={styles.iconButton}
            href={customerDraft ? "/admin/drafts" : demo ? "/urunlerimiz/dijital-davetiyeler" : `/admin/${id}`}
            aria-label={customerDraft ? "Taslaklarım’a dön" : demo ? "Dijital davetiyelere geri dön" : "Etkinliğe geri dön"}
          ><ArrowLeft size={18} /></a>
        )}
        <span className={styles.toolbarDivider} aria-hidden="true" />
        <div className={styles.titleGroup}><p>{demo ? "CANLI ÖRNEK ÖNİZLEME" : "DAVETİYE STÜDYOSU"}</p><h1>{demo ? `${form.bride_name} & ${form.groom_name}` : wedding.data?.title || "Davetiyenizi hazırlayın"}</h1></div>
      </div>
      <div className={styles.toolbarActions}>
        {mobile ? (
          <details className={styles.actionsMenu} ref={actionsMenu}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.currentTarget.open = false;
                event.currentTarget.querySelector("summary")?.focus();
              }
            }}>
            <summary aria-label="Diğer işlemler"><Ellipsis size={20} /></summary>
            <div onClick={() => { if (actionsMenu.current) actionsMenu.current.open = false; }}>
              {toolbarTools}
              <button className={styles.toolButton} type="button" onClick={() => setFramed(!framed)}>
                {framed ? "Geniş önizleme" : "Telefon maketi"}
              </button>
            </div>
          </details>
        ) : toolbarTools}
        <div className={styles.status} data-state={saveState}><i /><span>{stateLabel}</span></div>
        <button className={styles.saveButton} type="button" disabled={demo ? busy : !canEdit || saveState === "saving" || saveState === "saved"} onClick={() => void (demo ? saveCustomerDraft() : persist(latestForm.current))}>{saveState === "saving" ? <LoaderCircle size={15} className="animate-spin" /> : <Check size={15} />} Kaydet</button>
        {isPublished && publicUrl ? <a className={styles.toolButton} href={publicUrl} target="_blank" rel="noreferrer"><ExternalLink size={15} /><span>Görüntüle</span></a> : null}
        <button className={styles.publishButton} type="button" disabled={(!demo && !canEdit) || busy || saveState === "saving"} onClick={() => void (mobile && demo ? saveCustomerDraft(true) : publish())}>
          {mobile && demo ? `Satın Al ${invitationPrice} →` : <><Send size={15} /> Yayınla</>}
        </button>
      </div>
    </header>
    {demo ? <section className={styles.upgradeNotice} aria-label="Davetiye taslağı bilgisi"><div><Sparkles size={20} /><span><strong>Canlı davetiye önizlemesi</strong><p>Kaydet veya Yayınla ile davetiyeyi Taslaklarım’a ekleyin. Ödeme ve organizasyon adımlarını oradan tamamlayabilirsiniz.</p></span></div></section> : !canEdit ? <section className={styles.upgradeNotice} aria-label="Dijital davetiye ek ürün bilgisi"><div><Sparkles size={20} /><span><strong>Stüdyo önizleme modunda</strong><p>Düzenleme ve yayınlama için Dijital Davetiye ek ürünü gerekir.</p></span></div><a href={purchaseWhatsappUrl} target="_blank" rel="noreferrer"><MessageCircle size={16} /> İletişime geç</a></section> : null}
    {error ? <div className={styles.error} role="alert">{error}</div> : null}
    <div className={styles.workspace}>
      {navigation}
      {mobile ? (
        <dialog ref={sheet} className={styles.sheet} aria-labelledby="sheet-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) event.currentTarget.close();
          }}>
          <header className={styles.sheetHeader}
            onPointerDown={(event) => {
              if (event.target instanceof Element && event.target.closest("button")) return;
              dragStart.current = event.clientY;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (dragStart.current !== null && sheet.current)
                sheet.current.style.translate = `0 ${Math.max(0, event.clientY - dragStart.current)}px`;
            }}
            onPointerUp={(event) => {
              if (dragStart.current !== null && event.clientY - dragStart.current > 70) sheet.current?.close();
              dragStart.current = null;
              if (sheet.current) sheet.current.style.translate = "";
            }}
            onPointerCancel={() => {
              dragStart.current = null;
              if (sheet.current) sheet.current.style.translate = "";
            }}>
            <h2 id="sheet-title">{sections[sectionIndex][1]}</h2>
            <button type="button" data-sheet-close aria-label="Paneli kapat" onClick={() => sheet.current?.close()}><X size={19} /></button>
          </header>
          {controls}
          <footer className={styles.sheetFooter}>
            <button type="button" disabled={sectionIndex === 0} onClick={() => selectSection(sections[sectionIndex - 1][0])}>‹ Önceki</button>
            {visibilityKey && <label>
              <input type="checkbox" disabled={!demo && !canEdit} checked={!form[visibilityKey]}
                onChange={(event) => update(visibilityKey, !event.target.checked)} />
              Bu bölümü kullanmıyorum
            </label>}
            {sectionIndex < sections.length - 1
              ? <button type="button" onClick={() => selectSection(sections[sectionIndex + 1][0])}>Sonraki ›</button>
              : <button type="button" onClick={() => sheet.current?.close()}>Bitti</button>}
          </footer>
        </dialog>
      ) : <section className={styles.panel}>{controls}</section>}
      <aside ref={previewStage} className={styles.previewStage} data-framed={framed} aria-label="Telefon içinde canlı davetiye önizlemesi">
        <button type="button" className={styles.fullscreenButton} onClick={() => void togglePreviewFullscreen()} aria-label={previewFullscreen ? "Tam ekrandan çık" : "Önizlemeyi tam ekran aç"}>{previewFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}<span>{previewFullscreen ? "Tam ekrandan çık" : "Tam ekran"}</span></button>
        <div className={styles.phone}>
          <div className={styles.screen}><div ref={previewScroll} data-invitation-scroll-root className={styles.screenScroll}><div ref={previewContent} data-invitation-preview-scale className={styles.screenScale} style={{ transform: `scale(${previewScale})` }}><InvitationRenderer key={replayKey} content={demoTheme ? { ...form, theme_id: themeKey(demoTheme) } : form}
            preview={mobile && !framed ? replayKey === 0 : !demoTheme && !(currentTheme?.design?.eucalyptusEdition && replayKey > 0)}
            demo={demo} scrollRoot={previewScroll.current} /></div></div></div>
          <img className={styles.phoneFrame} src="/editor/phone-14-frame.png" alt="Mor iPhone çerçevesi ve Dynamic Island" />
        </div>
        <span className={styles.previewHint}>Telefon içinde kaydırarak kontrol edin</span>
      </aside>
    </div>
    {mobile && <button className={styles.helpButton} type="button" onClick={() => setShowHowTo(true)}>
      <CircleHelp size={16} /> Yardım
    </button>}
    {showHowTo ? <div className={styles.helpBackdrop} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowHowTo(false); }}><section className={styles.helpDialog} role="dialog" aria-modal="true" aria-labelledby="invitation-help-title"><button type="button" className={styles.helpClose} onClick={() => setShowHowTo(false)} aria-label="Yardımı kapat">×</button><span>KISA REHBER</span><h2 id="invitation-help-title">Davetiyenizi düzenleyin</h2><ol><li>Bölüm sekmelerinden düzenlemek istediğiniz alanı seçin.</li><li>Telefon ekranı bağımsız kayar; alan değişiklikleri önizlemeyi yeniden yüklemez.</li><li>{demo ? "Kaydet taslağınızı saklar. Satın Al ödeme ekranına götürür." : "Kaydet taslağı günceller. Yayınla davetlilerin göreceği sürümü günceller."}</li><li>Açılışı oynat, animasyonu telefonun başından yeniden başlatır.</li></ol><button type="button" className={styles.helpDone} onClick={() => setShowHowTo(false)}>Düzenlemeye dön</button></section></div> : null}
  </div>);
}
export default function DigitalInvitationPage() {
  return <DigitalInvitationEditor />;
}
function EditorHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) { return <div className={styles.sectionHeading}><span>{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>; }
function EditorField({ label, value, onChange, textarea = false, type = "text", ...props }: { label: string; value: string; onChange: (value: string) => void; textarea?: boolean; type?: string; maxLength?: number; placeholder?: string }) { return <label className={styles.field}><span>{label}</span>{textarea ? <textarea value={value} onChange={(event) => onChange(event.target.value)} {...props} /> : <input type={type} value={value} onChange={(event) => onChange(event.target.value)} {...props} />}</label>; }
function EditorToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) { return <label className={styles.toggle}><span>{label}</span><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /></label>; }
