import type { Locale } from "@/lib/i18n";

// Inline SVG: flag emoji are not rendered on Windows.
const flags: Record<Locale, React.ReactNode> = {
  pl: (
    <>
      <rect width="60" height="40" fill="#fff" />
      <rect y="20" width="60" height="20" fill="#dc143c" />
    </>
  ),
  en: (
    <>
      <rect width="60" height="40" fill="#012169" />
      <path d="M0 0L60 40M60 0L0 40" stroke="#fff" strokeWidth="8" />
      <path d="M0 0L60 40M60 0L0 40" stroke="#c8102e" strokeWidth="3" />
      <path d="M30 0V40M0 20H60" stroke="#fff" strokeWidth="13" />
      <path d="M30 0V40M0 20H60" stroke="#c8102e" strokeWidth="8" />
    </>
  ),
};

export default function Flag({ locale }: { locale: Locale }) {
  return (
    <svg
      viewBox="0 0 60 40"
      className="h-4 w-6 shrink-0 rounded-[2px] ring-1 ring-neutral-300"
      aria-hidden="true"
      focusable="false"
    >
      {flags[locale]}
    </svg>
  );
}
