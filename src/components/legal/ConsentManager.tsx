"use client";

import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";
import { Cookie, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Consent = { necessary: true; analytics: boolean; marketing: boolean; version: 1 };
const cookieName = "shineqr_consent";

function readConsent(): Consent | null {
  const value = document.cookie.split("; ").find((item) => item.startsWith(`${cookieName}=`))?.split("=")[1];
  if (!value) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(value)) as Consent;
    return parsed.version === 1 ? parsed : null;
  } catch {
    return null;
  }
}

export function ConsentManager() {
  const [consent, setConsent] = useState<Consent | null | undefined>(undefined);
  const [settings, setSettings] = useState(false);
  const [choices, setChoices] = useState({ analytics: false, marketing: false });
  const panel = useRef<HTMLElement>(null);
  const reopen = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  useEffect(() => setConsent(readConsent()), []);

  useEffect(() => {
    if (settings) panel.current?.focus({ preventScroll: true });
    else if (restoreFocus.current) {
      reopen.current?.focus({ preventScroll: true });
      restoreFocus.current = false;
    }
  }, [settings, consent]);

  function openSettings() {
    restoreFocus.current = !!consent;
    setChoices({ analytics: !!consent?.analytics, marketing: !!consent?.marketing });
    setSettings(true);
  }

  function save(analytics: boolean, marketing: boolean) {
    const next: Consent = { necessary: true, analytics, marketing, version: 1 };
    document.cookie = `${cookieName}=${encodeURIComponent(JSON.stringify(next))}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    setConsent(next);
    setSettings(false);
  }

  if (consent === undefined) return null;
  return (
    <>
      {consent?.analytics ? <Analytics /> : null}
      {!consent || settings ? (
        <section ref={panel} className="consent-panel" role="dialog" tabIndex={-1}
          aria-labelledby="consent-title" data-settings={settings}
          onKeyDown={(event) => { if (settings && event.key === "Escape") setSettings(false); }}>
          <div className="consent-content">
            <div className="consent-heading">
              <Cookie size={24} aria-hidden="true" />
              <strong id="consent-title">Çerez tercihleri</strong>
              {settings && <button className="consent-close" type="button" aria-label="Tercihleri kapat" onClick={() => setSettings(false)}>
                <X size={19} aria-hidden="true" />
              </button>}
            </div>
            <p>
              {settings ? "Hangi çerezlere izin vereceğinizi seçin." : "Oturum ve güvenlik için zorunlu çerezler kullanıyoruz. Analitik ve pazarlama çerezleri yalnızca izninizle etkinleşir."}
              {" "}<Link href="/hukuki/cerez-politikasi">Çerez Politikası</Link>
            </p>
            {settings ? (
              <div className="consent-options">
                <label>
                  <span>Zorunlu<small>Oturum, güvenlik ve tercihleriniz için gereklidir.</small></span>
                  <input type="checkbox" role="switch" aria-label="Zorunlu" checked disabled />
                </label>
                <label>
                  <span>Analitik<small>Site kullanımını Vercel Analytics ile ölçmemize izin verir.</small></span>
                  <input id="consent-analytics" type="checkbox" role="switch" aria-label="Analitik"
                    checked={choices.analytics} onChange={(event) => setChoices({ ...choices, analytics: event.target.checked })} />
                </label>
                <label>
                  <span>Pazarlama<small>Pazarlama amaçlı çerezlere izin verir.</small></span>
                  <input id="consent-marketing" type="checkbox" role="switch" aria-label="Pazarlama"
                    checked={choices.marketing} onChange={(event) => setChoices({ ...choices, marketing: event.target.checked })} />
                </label>
              </div>
            ) : null}
          </div>
          <div className="consent-actions">
            {settings ? (
              <button type="button" onClick={() => save(choices.analytics, choices.marketing)}>Tercihleri kaydet</button>
            ) : (
              <button type="button" onClick={openSettings}><SlidersHorizontal size={16} aria-hidden="true" />Tercihleri yönet</button>
            )}
            <button type="button" className="consent-choice" onClick={() => save(false, false)}>Yalnızca zorunlu</button>
            <button type="button" className="consent-choice" onClick={() => save(true, true)}>Tümünü kabul et</button>
          </div>
        </section>
      ) : (
        <button ref={reopen} type="button" className="consent-reopen" onClick={openSettings} aria-label="Çerez tercihleri" title="Çerez tercihleri">
          <Cookie size={19} aria-hidden="true" /><span>Çerez tercihleri</span>
        </button>
      )}
    </>
  );
}
