import { useCallback, useMemo, type ReactNode } from 'react'
import { I18nContext } from './i18n-context'
import { formatMessage, getTranslations, type Locale } from './i18n-data'

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const dictionary = useMemo(() => getTranslations(locale), [locale])
  const t = useCallback(
    (key: keyof typeof dictionary, replacements?: Record<string, string>) =>
      formatMessage(dictionary[key], replacements),
    [dictionary],
  )

  return (
    <I18nContext.Provider
      value={{
        locale,
        t,
      }}
    >
      {children}
    </I18nContext.Provider>
  )
}
