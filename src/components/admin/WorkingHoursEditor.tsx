"use client";

import { Clock3, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import {
  formatWorkingHours,
  parseWorkingHours,
  type WorkingDayEntry,
  type WorkingDayStatus,
} from "@/lib/working-hours";

export function WorkingHoursEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const parsed = parseWorkingHours(value);
  const [entries, setEntries] = useState<WorkingDayEntry[]>(parsed.entries);
  const [legacyMode, setLegacyMode] = useState(!parsed.recognized);

  useEffect(() => {
    const next = parseWorkingHours(value);
    if (next.recognized) {
      setEntries(next.entries);
      setLegacyMode(false);
    }
  }, [value]);

  function commit(next: WorkingDayEntry[]) {
    setEntries(next);
    onChange(formatWorkingHours(next));
  }

  function update(day: string, patch: Partial<WorkingDayEntry>) {
    commit(entries.map((entry) => entry.day === day ? { ...entry, ...patch } : entry));
  }

  function applyWeekdayHours() {
    const monday = entries[0];
    commit(entries.map((entry, index) => index < 5 ? {
      ...entry,
      status: monday.status,
      opensAt: monday.opensAt,
      closesAt: monday.closesAt,
    } : entry));
  }

  if (legacyMode) {
    return (
      <div className="working-hours-editor working-hours-legacy">
        <div className="working-hours-title"><Clock3 size={18} /><div><strong>Çalışma saatleri</strong><small>Mevcut kayıt serbest metin biçiminde.</small></div></div>
        <textarea value={value} maxLength={240} rows={4} onChange={(event) => onChange(event.target.value)} />
        <button type="button" className="admin-button" onClick={() => { setLegacyMode(false); commit(entries); }}>Gün bazlı editöre geç</button>
        <small>Bu işlem mevcut metni gün bazlı programa dönüştürür. Kaydetmeden önce saatleri kontrol edin.</small>
      </div>
    );
  }

  return (
    <fieldset className="working-hours-editor">
      <legend className="working-hours-title"><Clock3 size={18} /><span><strong>Çalışma saatleri</strong><small>Her günün durumunu ve saat aralığını ayrı ayrı belirleyin.</small></span></legend>
      <div className="working-hours-toolbar">
        <button type="button" className="admin-button" onClick={applyWeekdayHours}><Copy size={15} /> Pazartesiyi hafta içine uygula</button>
      </div>
      <div className="working-hours-list">
        {entries.map((entry) => (
          <div className="working-hours-row" key={entry.day}>
            <strong>{entry.day}</strong>
            <label>
              <span className="sr-only">{entry.day} durumu</span>
              <select value={entry.status} onChange={(event) => update(entry.day, { status: event.target.value as WorkingDayStatus })}>
                <option value="unspecified">Belirtilmedi</option>
                <option value="open">Açık</option>
                <option value="closed">Kapalı</option>
              </select>
            </label>
            {entry.status === "open" ? (
              <div className="working-hours-times">
                <label><span className="sr-only">{entry.day} açılış</span><input type="time" value={entry.opensAt} onChange={(event) => update(entry.day, { opensAt: event.target.value })} /></label>
                <span>–</span>
                <label><span className="sr-only">{entry.day} kapanış</span><input type="time" value={entry.closesAt} onChange={(event) => update(entry.day, { closesAt: event.target.value })} /></label>
              </div>
            ) : <small className="working-hours-state">{entry.status === "closed" ? "Tüm gün kapalı" : "Mağazada gösterilmez"}</small>}
          </div>
        ))}
      </div>
      <small className="working-hours-note">Saatler dijital mağazanızın “Çalışma Saatleri” bölümünde gösterilir.</small>
    </fieldset>
  );
}
