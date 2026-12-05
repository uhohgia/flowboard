// Regression tests for the SEO and GEO fixes (priority 1 and 2).
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

// Vitest runs from the project folder.
const read = (path: string) => readFileSync(resolve(path), 'utf8')
const parse = (path: string) => new DOMParser().parseFromString(read(path), 'text/html')
const site = parse('index.html')
const content = (selector: string) => site.querySelector(selector)?.getAttribute('content') ?? ''

describe('showcase page', () => {
  it('has readable content without JavaScript', () => {
    expect(site.documentElement.lang).toBe('en')
    expect(site.querySelectorAll('h1')).toHaveLength(1)
    expect(site.querySelectorAll('main h2').length).toBeGreaterThanOrEqual(3)
    expect(site.querySelector('main')?.textContent?.split(/\s+/).length).toBeGreaterThan(200)
    expect(site.querySelector('script[type=module]')).toBeNull()
    expect(site.querySelector('a[href="/app/"]')).not.toBeNull()
  })

  it('has a title, description and sharing tags', () => {
    expect(site.title.length).toBeGreaterThan(20)
    expect(site.title.length).toBeLessThanOrEqual(60)
    expect(content('meta[name=description]').length).toBeGreaterThan(70)
    expect(content('meta[name=description]').length).toBeLessThanOrEqual(160)
    expect(content('meta[property="og:title"]')).toBe(site.title)
    expect(content('meta[property="og:description"]')).toBe(content('meta[name=description]'))
    expect(content('meta[name="twitter:card"]')).toBe('summary_large_image')
    expect(site.querySelector('meta[name=robots]')).toBeNull()
  })

  it('has structured data that matches the visible questions', () => {
    const data = JSON.parse(site.querySelector('script[type="application/ld+json"]')!.textContent!)
    const [app, faq] = data['@graph']
    expect(app['@type']).toBe('SoftwareApplication')
    const questions = faq.mainEntity.map((q: { name: string; acceptedAnswer: { text: string } }) => [q.name, q.acceptedAnswer.text])
    const visible = [...site.querySelectorAll('#faq ~ h3')].map((h) => [h.textContent, h.nextElementSibling?.textContent])
    expect(visible).toEqual(questions)
  })

  it('gives every image alt text, a size and a real file', () => {
    for (const img of site.querySelectorAll('img')) {
      expect(img.hasAttribute('alt')).toBe(true)
      expect(img.getAttribute('width')).toBeTruthy()
      expect(img.getAttribute('height')).toBeTruthy()
      expect(existsSync(resolve(`public${img.getAttribute('src')}`))).toBe(true)
    }
    expect(existsSync(resolve('public/og-image.jpg'))).toBe(true)
  })

  it('uses the FlowBoard icon', () => {
    expect(read('public/favicon.svg')).toContain('#0369a1')
  })
})

describe('app page', () => {
  it('stays out of search results', () => {
    expect(parse('app/index.html').querySelector('meta[name=robots]')?.getAttribute('content')).toBe('noindex, nofollow')
  })
})

describe('old links', () => {
  const visit = (search: string, hash: string) => {
    const replace = vi.fn()
    new Function('window', read('public/forward.js'))({ location: { search, hash, replace } })
    return replace
  }

  it.each([
    ['', '#/board/b1'],
    ['?code=abc', ''],
    ['', '#access_token=abc'],
    ['', '#error=access_denied'],
  ])('forwards "%s%s" to the app', (search, hash) => {
    expect(visit(search, hash)).toHaveBeenCalledWith(`/app/${search}${hash}`)
  })

  it.each([
    ['', ''],
    ['', '#features'],
    ['?utm_source=x', ''],
  ])('leaves "%s%s" on the showcase page', (search, hash) => {
    expect(visit(search, hash)).not.toHaveBeenCalled()
  })
})
