import { createContext, useContext, type ComponentType } from "react";

import { DEFAULT_LOCALE, getTranslator, type Locale } from "./index";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export const I18nProvider = LocaleContext.Provider;

export const useTranslation = () => {
  const locale = useContext(LocaleContext);
  return { locale, t: getTranslator(locale) };
};

/**
 * Wraps a top-level island. Every Astro island is a separate React tree, so each one receives
 * the request locale as a prop (no shared server state between concurrent requests).
 */
export const withI18n = <P extends object>(Component: ComponentType<P>) =>
  function LocalizedIsland({ locale, ...props }: P & { locale?: Locale }) {
    const content = <Component {...(props as P)} />;
    return locale ? <I18nProvider value={locale}>{content}</I18nProvider> : content;
  };
