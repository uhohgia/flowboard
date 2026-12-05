import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/**
 * Content Security Policy for production builds: only our own scripts run, and data can only be sent
 * to this app and its Supabase project. Not applied in development, which needs inline scripts.
 * `frame-ancestors` can't be set from a page, so add it (or X-Frame-Options) at the web host.
 */
export function contentSecurityPolicy(supabaseUrl: string | undefined): Plugin {
  const api = supabaseUrl ? new URL(supabaseUrl).origin : ''
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    `connect-src 'self' ${api} ${api.replace(/^http/, 'ws')}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
      { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head' },
    ],
  }
}

/**
 * Search and sharing files that depend on the public address, set with `VITE_SITE_URL`:
 * canonical and Open Graph addresses on the showcase page, `sitemap.xml` and `robots.txt`.
 */
export function discovery(siteUrl: string | undefined): Plugin {
  const site = siteUrl ? new URL(siteUrl).origin : ''
  return {
    name: 'discovery',
    apply: 'build',
    buildStart() {
      if (!site) this.warn('VITE_SITE_URL is not set: leaving out the canonical URL, share image address and sitemap.')
    },
    transformIndexHtml(_html, ctx) {
      if (!site || ctx.path !== '/index.html') return
      const meta = (property: string, content: string) => ({
        tag: 'meta',
        attrs: { property, content },
        injectTo: 'head' as const,
      })
      const image = `${site}/og-image.jpg`
      return [
        { tag: 'link', attrs: { rel: 'canonical', href: `${site}/` }, injectTo: 'head' },
        meta('og:url', `${site}/`),
        meta('og:image', image),
        meta('og:image:width', '1200'),
        meta('og:image:height', '630'),
        meta('og:image:alt', 'FlowBoard, a private kanban board'),
        { tag: 'meta', attrs: { name: 'twitter:image', content: image }, injectTo: 'head' },
      ]
    },
    generateBundle() {
      // `/app/` isn't disallowed on purpose: crawlers need to load it to see its `noindex`.
      const robots = ['User-agent: *', 'Allow: /', ...(site ? ['', `Sitemap: ${site}/sitemap.xml`] : [])]
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `${robots.join('\n')}\n` })
      if (!site) return
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site}/</loc></url>
</urlset>
`,
      })
    },
  }
}

/** `VITE_SITE_URL` if set, otherwise the production domain Vercel provides while building. */
export function siteAddress(configured: string | undefined, vercelDomain: string | undefined): string | undefined {
  return configured || (vercelDomain ? `https://${vercelDomain}` : undefined)
}

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url))

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())
  return {
    // Two real pages (the showcase at `/`, the app at `/app/`), so unknown paths aren't served as the app.
    appType: 'mpa',
    plugins: [react(), contentSecurityPolicy(env.VITE_SUPABASE_URL), discovery(siteAddress(env.VITE_SITE_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL))],
    build: { rolldownOptions: { input: { site: page('index.html'), app: page('app/index.html') } } },
  }
})
