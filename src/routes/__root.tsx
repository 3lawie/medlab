import '../index.css'
import { createRootRoute, Outlet, HeadContent, Scripts } from '@tanstack/react-router'
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { LangProvider } from '@/lib/i18n'
import { getLangFn } from '@/lib/i18n/lang.fn'
import { dirOf } from '@/lib/i18n/dict'

export const Route = createRootRoute({
  loader: async () => ({ lang: await getLangFn() }),
  component: RootLayout,
})

function RootLayout() {
  // Root route context isn't inferred through the router generic (same
  // limitation closfa hit) — the router always provides queryClient.
  const { queryClient } = Route.useRouteContext() as unknown as { queryClient: QueryClient }
  const { lang } = Route.useLoaderData()

  return (
    <html lang={lang} dir={dirOf(lang)}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>MedLab</title>
        <HeadContent />
      </head>
      <body className="bg-bg text-body min-h-screen font-sans">
        <QueryClientProvider client={queryClient}>
          <LangProvider lang={lang}>
            <Outlet />
          </LangProvider>
        </QueryClientProvider>
        <Scripts />
      </body>
    </html>
  )
}
