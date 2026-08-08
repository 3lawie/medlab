import { createContext, useContext, type ReactNode } from 'react'
import { dict, defaultLang, dirOf, type DictKey, type Lang } from './dict'

const LangCtx = createContext<{ lang: Lang; dir: 'rtl' | 'ltr' }>({
  lang: defaultLang,
  dir: dirOf(defaultLang),
})

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <LangCtx.Provider value={{ lang, dir: dirOf(lang) }}>{children}</LangCtx.Provider>
}

export function useLang() {
  return useContext(LangCtx)
}

/** Translate a UI key in the active language, English fallback. */
export function useT() {
  const { lang } = useContext(LangCtx)
  return (key: DictKey): string => dict[lang][key] ?? dict.en[key]
}
