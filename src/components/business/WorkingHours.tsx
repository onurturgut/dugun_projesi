import { Clock3 } from "lucide-react";
import { parseWorkingHours } from "@/lib/working-hours";
import styles from "./business.module.css";

export function WorkingHours({ value, isDemo = false }: { value?: string | null; isDemo?: boolean }) {
  if (!value?.trim()) return null;

  const { entries, recognized } = parseWorkingHours(value);
  const rows = isDemo
    ? [
        { day: "Pzt – Cuma", hours: "09:00 – 19:00" },
        { day: "Cumartesi", hours: "09:00 – 18:00" },
        { day: "Pazar", hours: "Kapalı" },
      ]
    : entries.filter((entry) => entry.status !== "unspecified").map((entry) => ({
        day: entry.day,
        hours: entry.status === "closed" ? "Kapalı" : `${entry.opensAt} – ${entry.closesAt}`,
      }));

  return (
    <div className={styles.sidebarBlock}>
      <h3><Clock3 size={20} aria-hidden="true" /> Çalışma Saatleri</h3>
      {isDemo || recognized ? (
        <dl>
          {rows.map(({ day, hours }) => (
            <div key={day}>
              <dt>{day}</dt>
              <dd>{hours}</dd>
            </div>
          ))}
        </dl>
      ) : <p>{value}</p>}
    </div>
  );
}
