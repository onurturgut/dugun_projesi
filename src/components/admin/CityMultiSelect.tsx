"use client";

import { Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { TURKEY_CITIES } from "@/lib/turkey-cities";

export function CityMultiSelect({ value, onChange, max = 20 }: { value: string[]; onChange: (cities: string[]) => void; max?: number }) {
  const [search, setSearch] = useState("");
  const visible = useMemo(() => TURKEY_CITIES.filter((city) => city.toLocaleLowerCase("tr-TR").includes(search.toLocaleLowerCase("tr-TR"))), [search]);
  function toggle(city: string) {
    if (value.includes(city)) onChange(value.filter((item) => item !== city));
    else if (value.length < max) onChange([...value, city]);
  }
  return <fieldset className="city-multi-select">
    <legend>Hizmet verilen şehirler <small>{value.length}/{max}</small></legend>
    <div className="city-selected">{value.map((city) => <button type="button" key={city} onClick={() => toggle(city)}>{city}<X size={13} /></button>)}{!value.length ? <span>Henüz il seçilmedi.</span> : null}</div>
    <label className="city-search"><Search size={16} /><span className="sr-only">İl ara</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="81 il arasında ara…" /></label>
    <div className="city-options" role="group" aria-label="Türkiye illeri">{visible.map((city) => <button type="button" key={city} aria-pressed={value.includes(city)} onClick={() => toggle(city)} disabled={!value.includes(city) && value.length >= max}>{city}</button>)}</div>
  </fieldset>;
}
