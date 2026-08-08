import { createServerFn } from '@tanstack/react-start'
import { getCookie, setCookie } from '@tanstack/react-start/server'
import { z } from 'zod'
import { defaultLang, langs, type Lang } from './dict'

const LANG_COOKIE = 'medlab_lang'

/** Read the UI language cookie (root-route loader runs this on the server for SSR). */
export const getLangFn = createServerFn({ method: 'GET' }).handler(async (): Promise<Lang> => {
  const c = getCookie(LANG_COOKIE)
  return (langs as string[]).includes(c ?? '') ? (c as Lang) : defaultLang
})

export const setLangFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ lang: z.enum(['ar', 'en']) }))
  .handler(async ({ data }) => {
    setCookie(LANG_COOKIE, data.lang, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
    })
    return { lang: data.lang }
  })
