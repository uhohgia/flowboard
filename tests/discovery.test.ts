// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { discovery } from '../vite.config.ts'

/** Run the plugin's build hooks the way Vite would. */
function build(siteUrl: string | undefined) {
  const plugin = discovery(siteUrl) as unknown as {
    buildStart: () => void
    transformIndexHtml: (html: string, ctx: { path: string }) => { attrs: Record<string, string> }[] | undefined
    generateBundle: () => void
  }
  const files: Record<string, string> = {}
  const context = {
    warn: vi.fn(),
    emitFile: (file: { fileName: string; source: string }) => (files[file.fileName] = file.source),
  }
  plugin.buildStart.call(context)
  plugin.generateBundle.call(context)
  return { files, warn: context.warn, tags: (path: string) => plugin.transformIndexHtml('', { path }) }
}

describe('search files', () => {
  it('adds a sitemap, canonical address and share image when the address is set', () => {
    const { files, tags } = build('https://example.com/ignored')
    expect(files['robots.txt']).toContain('Sitemap: https://example.com/sitemap.xml')
    expect(files['sitemap.xml']).toContain('<loc>https://example.com/</loc>')
    const attrs = tags('/index.html')!.map((t) => t.attrs)
    expect(attrs).toContainEqual({ rel: 'canonical', href: 'https://example.com/' })
    expect(attrs).toContainEqual({ property: 'og:image', content: 'https://example.com/og-image.jpg' })
    expect(tags('/app/index.html')).toBeUndefined()
  })

  it('leaves them out, with a warning, when it is not', () => {
    const { files, warn, tags } = build(undefined)
    expect(files['robots.txt']).toBe('User-agent: *\nAllow: /\n')
    expect(files).not.toHaveProperty('sitemap.xml')
    expect(tags('/index.html')).toBeUndefined()
    expect(warn).toHaveBeenCalled()
  })
})
