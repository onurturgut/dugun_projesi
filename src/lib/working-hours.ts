export const WORKING_DAYS = [
  "Pazartesi",
  "Salı",
  "Çarşamba",
  "Perşembe",
  "Cuma",
  "Cumartesi",
  "Pazar",
] as const;

export type WorkingDay = (typeof WORKING_DAYS)[number];
export type WorkingDayStatus = "unspecified" | "open" | "closed";
export type WorkingDayEntry = {
  day: WorkingDay;
  status: WorkingDayStatus;
  opensAt: string;
  closesAt: string;
};

export function emptyWorkingHours(): WorkingDayEntry[] {
  return WORKING_DAYS.map((day) => ({
    day,
    status: "unspecified",
    opensAt: "09:00",
    closesAt: "18:00",
  }));
}

export function formatWorkingHours(entries: WorkingDayEntry[]): string {
  return entries
    .filter((entry) => entry.status !== "unspecified")
    .map((entry) =>
      entry.status === "closed"
        ? `${entry.day}: Kapalı`
        : `${entry.day}: ${entry.opensAt}–${entry.closesAt}`,
    )
    .join("\n");
}

export function parseWorkingHours(value: string): {
  entries: WorkingDayEntry[];
  recognized: boolean;
} {
  const entries = emptyWorkingHours();
  const source = value.trim();
  if (!source) return { entries, recognized: true };

  let matchCount = 0;
  const lines = source.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  for (const line of lines) {
    const match = line.match(/^([^:]+):\s*(Kapalı|(\d{2}:\d{2})\s*[–-]\s*(\d{2}:\d{2}))$/i);
    if (!match) continue;
    const day = WORKING_DAYS.find((candidate) => candidate.toLocaleLowerCase("tr-TR") === match[1].trim().toLocaleLowerCase("tr-TR"));
    if (!day) continue;
    const target = entries.find((entry) => entry.day === day);
    if (!target) continue;
    if (match[2].toLocaleLowerCase("tr-TR") === "kapalı") {
      target.status = "closed";
    } else {
      target.status = "open";
      target.opensAt = match[3];
      target.closesAt = match[4];
    }
    matchCount += 1;
  }

  return { entries, recognized: matchCount === lines.length };
}
