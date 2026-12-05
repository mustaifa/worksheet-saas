"use client";
import type { BloomLang } from "@/lib/bloom/i18n";

const MONTHS: Record<BloomLang, string[]> = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  ar: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
};
const PLACEHOLDER: Record<BloomLang, { month: string; year: string }> = {
  en: { month: "Month", year: "Year" },
  ar: { month: "الشهر", year: "السنة" },
};

/**
 * Birth month as two plain dropdowns (month, year), value "YYYY-MM".
 * Used instead of <input type="month">, which some browsers show as a calendar
 * that starts at the current year and does not accept a typed year.
 */
export default function BirthMonthSelect({
  value,
  onChange,
  lang,
  label,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  lang: BloomLang;
  label: string;
  className: string;
}) {
  const [y = "", m = ""] = value ? value.split("-") : [];
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 19 }, (_, i) => String(thisYear - i));
  const set = (year: string, month: string) => onChange(year && month ? `${year}-${month}` : year || month ? `${year}-${month}` : "");

  return (
    <fieldset className="block text-sm">
      <legend>{label}</legend>
      <div className="mt-1 flex gap-2">
        <select aria-label={`${label}: ${PLACEHOLDER[lang].month}`} className={className} value={m} onChange={(e) => set(y, e.target.value)}>
          <option value="">{PLACEHOLDER[lang].month}</option>
          {MONTHS[lang].map((name, i) => (
            <option key={name} value={String(i + 1).padStart(2, "0")}>{name}</option>
          ))}
        </select>
        <select aria-label={`${label}: ${PLACEHOLDER[lang].year}`} className={className} value={y} onChange={(e) => set(e.target.value, m)}>
          <option value="">{PLACEHOLDER[lang].year}</option>
          {years.map((yr) => <option key={yr} value={yr}>{yr}</option>)}
        </select>
      </div>
    </fieldset>
  );
}
