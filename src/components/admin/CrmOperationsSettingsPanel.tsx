"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  MapPinned,
  Save,
  Sparkles,
  Store,
  Workflow,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { Account, PartnerSettings } from "@/lib/models";
import { Notice } from "./Fields";

export function CrmOperationsSettingsPanel() {
  const qc = useQueryClient();
  const [form, setForm] = useState<PartnerSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => api<Account>("/auth/me"),
  });
  const settings = useQuery({
    queryKey: ["partner-settings"],
    queryFn: () => api<PartnerSettings>("/admin/partner-settings"),
  });
  useEffect(() => {
    if (settings.data) setForm(settings.data);
  }, [settings.data]);
  const types = me.data?.business_types || [];

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    try {
      const updated = await api<PartnerSettings>("/admin/partner-settings", {
        method: "PATCH",
        body: JSON.stringify({
          profile: form.profile,
          brand: form.brand,
          locations: form.locations,
          organization_defaults: form.organization_defaults,
          notifications: form.notifications,
          privacy: form.privacy,
          operations: form.operations,
        }),
      });
      setForm(updated);
      await qc.invalidateQueries({ queryKey: ["partner-settings"] });
      toast.success("CRM operasyon ayarları kaydedildi.");
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "Ayarlar kaydedilemedi.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (settings.error) return <Notice>{settings.error.message}</Notice>;
  if (!form)
    return <div className="admin-empty">Operasyon ayarları yükleniyor…</div>;
  return (
    <form className="crm-operations-settings" onSubmit={save}>
      <header className="crm-pipeline-header">
        <div>
          <span>CRM AYARLARI</span>
          <h2>Operasyon varsayılanları</h2>
          <p>
            Yeni işlerde kullanılacak takvim, teslimat ve hatırlatma
            tercihlerini yönetin.
          </p>
        </div>
      </header>
      <aside className="crm-settings-store-note">
        <Store size={20} />
        <div>
          <strong>Mağaza bilgileri Dijital Mağaza’da yönetilir</strong>
          <p>
            İşletme adı, iletişim, çalışma saatleri, şubeler, görseller,
            hizmetler ve paketler bu ekranda tekrar edilmez.
          </p>
        </div>
        <Link className="admin-button" href="/admin/storefront">
          Dijital Mağazaya git
        </Link>
      </aside>

      {types.includes("photography") ? (
        <section className="admin-panel partner-settings-section business-type-settings">
          <header>
            <Camera size={21} />
            <div>
              <span className="business-type-eyebrow">FOTOĞRAFÇI</span>
              <h3>Çekim ve teslimat</h3>
              <p>Yeni çekimler için teslimat süresi ve dosya beklentisi.</p>
            </div>
          </header>
          <div className="partner-settings-grid">
            <NumberField
              label="Varsayılan teslim süresi (gün)"
              value={form.operations.photography.default_delivery_days}
              min={1}
              max={365}
              onChange={(value) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    photography: {
                      ...form.operations.photography,
                      default_delivery_days: value ?? 1,
                    },
                  },
                })
              }
            />
            <NumberField
              label="Beklenen dosya sayısı"
              value={form.operations.photography.default_expected_file_count}
              min={1}
              max={100000}
              optional
              onChange={(value) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    photography: {
                      ...form.operations.photography,
                      default_expected_file_count: value,
                    },
                  },
                })
              }
            />
            <Toggle
              label="Atama bildirimleri"
              description="Yeni çekim atamalarını bildirin."
              checked={form.operations.photography.assignment_notifications}
              onChange={(checked) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    photography: {
                      ...form.operations.photography,
                      assignment_notifications: checked,
                    },
                  },
                })
              }
            />
            <Toggle
              label="Teslimat gecikme uyarısı"
              description="Planlanan teslim tarihi aşıldığında uyarın."
              checked={form.operations.photography.delivery_delay_alerts}
              onChange={(checked) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    photography: {
                      ...form.operations.photography,
                      delivery_delay_alerts: checked,
                    },
                  },
                })
              }
            />
          </div>
        </section>
      ) : null}

      {types.includes("venue") ? (
        <section className="admin-panel partner-settings-section business-type-settings">
          <header>
            <MapPinned size={21} />
            <div>
              <span className="business-type-eyebrow">DÜĞÜN SALONU</span>
              <h3>Kapasite ve takvim</h3>
              <p>Yeni rezervasyonların kapasite ve çakışma davranışı.</p>
            </div>
          </header>
          <div className="partner-settings-grid">
            <label className="form-field">
              <span>Varsayılan salon</span>
              <select
                value={form.operations.venue.default_location_id ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    operations: {
                      ...form.operations,
                      venue: {
                        ...form.operations.venue,
                        default_location_id: e.target.value || null,
                      },
                    },
                  })
                }
              >
                <option value="">Seçilmedi</option>
                {form.locations
                  .filter((item) => item.active)
                  .map((item) => (
                    <option value={item.id} key={item.id}>
                      {item.name}
                    </option>
                  ))}
              </select>
              <small>Salonlar Dijital Mağaza’daki şubelerden gelir.</small>
            </label>
            <NumberField
              label="Varsayılan davetli sayısı"
              value={form.operations.venue.default_guest_count}
              min={1}
              max={100000}
              optional
              onChange={(value) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    venue: {
                      ...form.operations.venue,
                      default_guest_count: value,
                    },
                  },
                })
              }
            />
            <NumberField
              label="Eş zamanlı organizasyon kapasitesi"
              value={form.operations.venue.simultaneous_event_capacity}
              min={1}
              max={100}
              onChange={(value) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    venue: {
                      ...form.operations.venue,
                      simultaneous_event_capacity: value ?? 1,
                    },
                  },
                })
              }
            />
            <Toggle
              label="Takvim çakışması uyarısı"
              description="Kaydı engellemeden olası çakışmayı gösterir."
              checked={form.operations.venue.schedule_conflict_warning}
              onChange={(checked) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    venue: {
                      ...form.operations.venue,
                      schedule_conflict_warning: checked,
                    },
                  },
                })
              }
            />
            <Toggle
              label="Fotoğrafçı atama bildirimleri"
              description="Atama ve değişikliklerden haberdar olun."
              checked={
                form.operations.venue.photographer_assignment_notifications
              }
              onChange={(checked) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    venue: {
                      ...form.operations.venue,
                      photographer_assignment_notifications: checked,
                    },
                  },
                })
              }
            />
          </div>
        </section>
      ) : null}

      {types.includes("bridal") ? (
        <section className="admin-panel partner-settings-section business-type-settings">
          <header>
            <Sparkles size={21} />
            <div>
              <span className="business-type-eyebrow">GELİNLİK SALONU</span>
              <h3>Prova ve teslimat</h3>
              <p>Randevu, teslimat, iade ve kapora hatırlatmaları.</p>
            </div>
          </header>
          <div className="partner-settings-grid">
            <NumberField
              label="Varsayılan prova süresi (dakika)"
              value={form.operations.bridal.default_fitting_minutes}
              min={15}
              max={480}
              onChange={(value) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    bridal: {
                      ...form.operations.bridal,
                      default_fitting_minutes: value ?? 15,
                    },
                  },
                })
              }
            />
            <NumberField
              label="Teslimat hatırlatması (gün)"
              value={form.operations.bridal.delivery_reminder_days}
              min={0}
              max={365}
              onChange={(value) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    bridal: {
                      ...form.operations.bridal,
                      delivery_reminder_days: value ?? 0,
                    },
                  },
                })
              }
            />
            <Toggle
              label="Kiralama iade hatırlatmaları"
              description="Yaklaşan ve geciken iadeleri bildirin."
              checked={form.operations.bridal.rental_return_reminders}
              onChange={(checked) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    bridal: {
                      ...form.operations.bridal,
                      rental_return_reminders: checked,
                    },
                  },
                })
              }
            />
            <Toggle
              label="Kapora bildirimleri"
              description="Bekleyen kapora hareketlerini takip edin."
              checked={form.operations.bridal.deposit_notifications}
              onChange={(checked) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    bridal: {
                      ...form.operations.bridal,
                      deposit_notifications: checked,
                    },
                  },
                })
              }
            />
            <Toggle
              label="Fotoğrafçı atama bildirimleri"
              description="Atama ve değişikliklerden haberdar olun."
              checked={
                form.operations.bridal.photographer_assignment_notifications
              }
              onChange={(checked) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    bridal: {
                      ...form.operations.bridal,
                      photographer_assignment_notifications: checked,
                    },
                  },
                })
              }
            />
          </div>
        </section>
      ) : null}

      {types.includes("planner") ? (
        <section className="admin-panel partner-settings-section business-type-settings">
          <header>
            <Workflow size={21} />
            <div>
              <span className="business-type-eyebrow">ORGANİZASYON</span>
              <h3>Kurulum ve saha operasyonu</h3>
              <p>
                Yeni işlerin operasyon başlangıçlarını ve hatırlatmalarını
                belirleyin.
              </p>
            </div>
          </header>
          <div className="partner-settings-grid">
            <label className="form-field partner-settings-wide">
              <span>Varsayılan konsept</span>
              <input
                maxLength={160}
                value={form.operations.planner.default_concept}
                onChange={(e) =>
                  setForm({
                    ...form,
                    operations: {
                      ...form.operations,
                      planner: {
                        ...form.operations.planner,
                        default_concept: e.target.value,
                      },
                    },
                  })
                }
              />
            </label>
            <TimeField
              label="Kurulum başlangıcı"
              value={form.operations.planner.default_setup_time}
              onChange={(value) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    planner: {
                      ...form.operations.planner,
                      default_setup_time: value,
                    },
                  },
                })
              }
            />
            <TimeField
              label="Operasyon başlangıcı"
              value={form.operations.planner.default_operation_start_time}
              onChange={(value) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    planner: {
                      ...form.operations.planner,
                      default_operation_start_time: value,
                    },
                  },
                })
              }
            />
            <Toggle
              label="Tedarikçi hatırlatmaları"
              description="Tedarikçi görevlerini zamanında bildirin."
              checked={form.operations.planner.supplier_reminders}
              onChange={(checked) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    planner: {
                      ...form.operations.planner,
                      supplier_reminders: checked,
                    },
                  },
                })
              }
            />
            <Toggle
              label="Saha ekibi hatırlatmaları"
              description="Kurulum ve operasyon görevlerini bildirin."
              checked={form.operations.planner.field_team_reminders}
              onChange={(checked) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    planner: {
                      ...form.operations.planner,
                      field_team_reminders: checked,
                    },
                  },
                })
              }
            />
            <Toggle
              label="Takvim çakışması uyarısı"
              description="Kaydı engellemeden olası çakışmayı gösterir."
              checked={form.operations.planner.schedule_conflict_warning}
              onChange={(checked) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    planner: {
                      ...form.operations.planner,
                      schedule_conflict_warning: checked,
                    },
                  },
                })
              }
            />
            <Toggle
              label="Fotoğrafçı atama bildirimleri"
              description="Atama ve değişikliklerden haberdar olun."
              checked={
                form.operations.planner.photographer_assignment_notifications
              }
              onChange={(checked) =>
                setForm({
                  ...form,
                  operations: {
                    ...form.operations,
                    planner: {
                      ...form.operations.planner,
                      photographer_assignment_notifications: checked,
                    },
                  },
                })
              }
            />
          </div>
        </section>
      ) : null}

      <div className="partner-settings-actions">
        <button className="admin-button primary" disabled={busy}>
          <Save size={16} />
          {busy ? "Kaydediliyor…" : "Operasyon ayarlarını kaydet"}
        </button>
      </div>
    </form>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  optional,
  onChange,
}: {
  label: string;
  value: number | null;
  min: number;
  max: number;
  optional?: boolean;
  onChange: (value: number | null) => void;
}) {
  return (
    <label className="form-field">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        value={value ?? ""}
        placeholder={optional ? "İsteğe bağlı" : undefined}
        onChange={(e) =>
          onChange(
            e.target.value === "" && optional ? null : Number(e.target.value),
          )
        }
      />
    </label>
  );
}
function TimeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="form-field">
      <span>{label}</span>
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="partner-setting-toggle">
      <span>
        <strong>{label}</strong>
        <small>{description}</small>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}
