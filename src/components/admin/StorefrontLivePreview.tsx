"use client";

import Image from "next/image";
import { Clock3, Facebook, Instagram, MapPin, MessageCircle, Music2, Phone } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { BusinessCatalogItem, BusinessStorefront, PartnerSettings } from "@/lib/models";

export function StorefrontLivePreview({
  storefront,
  partner,
  profile,
}: {
  storefront: BusinessStorefront;
  partner: { name: string; logo_url: string; phone: string; address: string };
  profile: PartnerSettings["profile"];
}) {
  const catalog = useQuery({
    queryKey: ["storefront-catalog"],
    queryFn: () => api<BusinessCatalogItem[]>("/admin/storefront-catalog"),
  });
  const cover = storefront.cover_images[0];
  const activeItems = (catalog.data || []).filter((item) => item.active).slice(0, 4);
  const socials = [
    { href: profile.instagram_url, label: "Instagram", icon: Instagram },
    { href: profile.tiktok_url, label: "TikTok", icon: Music2 },
    { href: profile.facebook_url, label: "Facebook", icon: Facebook },
  ].filter((item) => item.href);
  return (
    <aside className="storefront-live-preview" aria-label="Canlı mağaza önizlemesi">
      <header><div><strong>Canlı önizleme</strong><span>Değişiklikleriniz kaydetmeden önce burada görünür.</span></div><i>{storefront.status === "published" ? "Yayında" : "Taslak"}</i></header>
      <div className="storefront-preview-browser">
        <div className="storefront-preview-bar"><span /><span /><span /><small>shineqr.com/isletmeler/{storefront.slug || "magaza"}</small></div>
        <div className="storefront-preview-hero">
          <div className="storefront-preview-profile">
            <span>{partner.logo_url ? <Image src={partner.logo_url} alt="" fill unoptimized sizes="64px" /> : partner.name.slice(0, 1)}</span>
            <div><h3>{profile.public_name || partner.name}</h3><p>{storefront.service_cities.join(", ") || "Hizmet bölgesi"}</p></div>
          </div>
          <p>{storefront.short_description || "Kısa mağaza açıklamanız burada görünecek."}</p>
          <div className="storefront-preview-actions">{storefront.whatsapp_phone ? <span><MessageCircle size={13} /> WhatsApp</span> : null}{storefront.show_phone ? <span><Phone size={13} /> Ara</span> : null}{storefront.show_address ? <span><MapPin size={13} /> Konum</span> : null}</div>
          {profile.working_hours ? <p className="storefront-preview-hours"><Clock3 size={14} /> <span>{profile.working_hours}</span></p> : null}
          <div className="storefront-preview-cover">{cover ? <Image src={cover} alt="" fill unoptimized sizes="480px" /> : <span>Kapak görseli ekleyin</span>}</div>
        </div>
        <div className="storefront-preview-catalog"><h4>Ürünler &amp; Hizmetler</h4><div>{activeItems.length ? activeItems.map((item) => <article key={item.id}>{item.image_url ? <span><Image src={item.image_url} alt="" fill unoptimized sizes="180px" /></span> : null}<strong>{item.name}</strong><small>{item.category}</small></article>) : <p>Yayınlanmış ürün veya hizmet ekleyin.</p>}</div></div>
        {socials.length ? <div className="storefront-preview-socials">{socials.map(({ href, label, icon: Icon }) => <span key={href}><Icon size={14} /> {label}</span>)}</div> : null}
      </div>
    </aside>
  );
}
