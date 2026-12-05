// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { siteAddress } from '../vite.config.ts'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const vercel = JSON.parse(read('vercel.json'))

describe('Vercel deployment', () => {
  it('only builds after lint and tests pass', () => {
    expect(vercel.buildCommand).toBe('npm run lint && npm test && npm run build')
  })

  it('blocks other sites from framing the pages', () => {
    const everywhere = vercel.headers.find((h: { source: string }) => h.source === '/(.*)').headers
    expect(everywhere).toContainEqual({ key: 'X-Frame-Options', value: 'DENY' })
    expect(everywhere).toContainEqual({ key: 'Content-Security-Policy', value: "frame-ancestors 'none'" })
  })

  it('uses the same Node version as the GitHub pipeline', () => {
    expect(JSON.parse(read('package.json')).engines.node).toBe('22.x')
    expect(read('.github/workflows/ci.yml')).toContain('node-version: 22')
  })
})

describe('public site address', () => {
  it('prefers the address you set', () => {
    expect(siteAddress('https://mine.example', 'project.vercel.app')).toBe('https://mine.example')
  })

  it('falls back to the Vercel production domain', () => {
    expect(siteAddress(undefined, 'project.vercel.app')).toBe('https://project.vercel.app')
  })

  it('is empty when neither is known', () => {
    expect(siteAddress('', undefined)).toBeUndefined()
  })
})
