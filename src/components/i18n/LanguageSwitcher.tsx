import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { LOCALE_COOKIE, LOCALES, type Locale } from "@/lib/i18n";
import { useTranslation, withI18n } from "@/lib/i18n/react";
import Flag from "./Flag";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

const persistLocale = (locale: Locale) => {
  document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax`;
};

interface LanguageSwitcherProps {
  /** Called after the choice is stored. The page is reloaded so that server-rendered texts follow. */
  onLocaleChange?: () => void;
}

function LanguageSwitcher({ onLocaleChange = () => window.location.reload() }: LanguageSwitcherProps) {
  const { locale, t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    itemRefs.current[LOCALES.indexOf(locale)]?.focus();

    const handleClickOutside = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, locale]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!isOpen) {
      return;
    }

    if (event.key === "Escape") {
      setIsOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (event.key === "Tab") {
      setIsOpen(false);
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const current = itemRefs.current.indexOf(document.activeElement as HTMLButtonElement);
      const step = event.key === "ArrowDown" ? 1 : -1;
      itemRefs.current[(current + step + LOCALES.length) % LOCALES.length]?.focus();
    }
  };

  const handleSelect = (next: Locale) => {
    setIsOpen(false);
    if (next === locale) {
      triggerRef.current?.focus();
      return;
    }

    persistLocale(next);
    onLocaleChange();
  };

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className="relative" ref={rootRef} onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        className="flex h-9 items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 hover:bg-neutral-100"
        aria-label={`${t("language.choose")} (${locale.toUpperCase()})`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        data-test-id="language-switcher"
      >
        <Flag locale={locale} />
      </button>
      {isOpen ? (
        <div
          className="absolute right-0 z-50 mt-2 w-28 rounded-md border border-neutral-200 bg-white p-1 shadow-md"
          role="menu"
          aria-label={t("language.choose")}
        >
          {LOCALES.map((option, index) => (
            <button
              key={option}
              ref={(element) => {
                itemRefs.current[index] = element;
              }}
              type="button"
              role="menuitemradio"
              aria-checked={option === locale}
              lang={option}
              className={`flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm hover:bg-neutral-100 ${
                option === locale ? "font-semibold text-neutral-900" : "text-neutral-700"
              }`}
              onClick={() => handleSelect(option)}
              data-test-id={`language-option-${option}`}
            >
              <Flag locale={option} />
              {option.toUpperCase()}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default withI18n(LanguageSwitcher);
