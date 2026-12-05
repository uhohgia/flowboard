// @vitest-environment node
// Checks on repository files. These read the migration files, not the live database.
import { readdirSync, readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import { describe, expect, it } from 'vitest'
import { contentSecurityPolicy } from '../vite.config.ts'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const migrations = readdirSync(new URL('../supabase/migrations', import.meta.url))
  .sort()
  .map((file) => read(`supabase/migrations/${file}`))
  .join('\n')
  .toLowerCase()

describe('database migrations', () => {
  const tables = [...migrations.matchAll(/create table (?:if not exists )?public\.(\w+)/g)].map((m) => m[1])

  it('creates the expected tables', () => {
    expect(tables.sort()).toEqual(['boards', 'cards'])
  })

  it.each(['boards', 'cards'])('protects %s with row level security and a policy per action', (table) => {
    expect(migrations).toContain(`alter table public.${table} enable row level security`)
    for (const action of ['select', 'insert', 'update', 'delete']) {
      expect(migrations).toMatch(new RegExp(`create policy \\S+ on public\\.${table}\\s+for ${action}`))
    }
  })

  it('never turns row level security off', () => {
    expect(migrations).not.toContain('disable row level security')
  })

  it('removes default access and rejects blank names', () => {
    expect(migrations).toContain('revoke all on public.boards, public.cards from public, anon, authenticated')
    expect(migrations).toContain('boards_name_not_blank')
    expect(migrations).toContain('cards_title_not_blank')
  })
})

describe('secrets', () => {
  it('keeps environment and key files out of git', () => {
    expect(read('.gitignore').split('\n')).toEqual(expect.arrayContaining(['.env', '.env.*', '!.env.example', '*.pem', '*.key']))
  })

  it('has only placeholders in the example file', () => {
    expect(read('.env.example')).not.toMatch(/sb_secret|eyJ[\w-]{20,}|https:\/\/[a-z]{20}\.supabase/)
  })
})

describe('production content security policy', () => {
  const plugin = contentSecurityPolicy('https://project.supabase.co') as Plugin & { transformIndexHtml: () => unknown }
  const [tag] = plugin.transformIndexHtml() as { attrs: { content: string } }[]
  const policy = tag.attrs.content

  it('applies to builds only', () => {
    expect(plugin.apply).toBe('build')
  })

  it('allows only our own scripts and our Supabase project', () => {
    expect(policy).toContain("script-src 'self';")
    expect(policy).toContain("connect-src 'self' https://project.supabase.co wss://project.supabase.co;")
    expect(policy).toContain("object-src 'none'")
  })
})
