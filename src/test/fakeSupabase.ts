/**
 * An in-memory stand-in for the Supabase client, covering the calls the app makes.
 * `setup.ts` swaps it in for `src/supabase.ts`, so tests can't reach a real database.
 */
type Row = Record<string, unknown>
type Table = 'boards' | 'cards'
type Op = 'select' | 'insert' | 'update' | 'delete'

export interface Write {
  table: Table
  op: Exclude<Op, 'select'>
  payload?: Row | Row[]
  filters: Row
}

let tables: Record<Table, Row[]> = { boards: [], cards: [] }
let failures: { table: Table; op: Op; message: string }[] = []
const listeners = new Set<() => void>()

export const db = {
  /** Every insert, update and delete attempted, in order. */
  writes: [] as Write[],
  rows: (table: Table) => tables[table],
  card: (id: string) => tables.cards.find((r) => r.id === id),
  seed(data: Partial<Record<Table, Row[]>>) {
    tables = { boards: structuredClone(data.boards ?? []), cards: structuredClone(data.cards ?? []) }
  },
  /** Make the next matching request fail. */
  failNext(table: Table, op: Op, message = 'Failed to fetch') {
    failures.push({ table, op, message })
  },
  /** Pretend another tab or device changed a card. */
  emitChange() {
    listeners.forEach((listener) => listener())
  },
  reset() {
    tables = { boards: [], cards: [] }
    failures = []
    listeners.clear()
    db.writes.length = 0
  },
}

class Query implements PromiseLike<{ data: unknown; error: { message: string } | null }> {
  private op: Op = 'select'
  private payload?: Row | Row[]
  private filters: Row = {}
  private sort?: { column: string; ascending: boolean }
  private slice?: [number, number]
  private one = false
  private table: Table

  constructor(table: Table) {
    this.table = table
  }

  select() {
    return this
  }
  insert(payload: Row | Row[]) {
    this.op = 'insert'
    this.payload = payload
    return this
  }
  update(payload: Row) {
    this.op = 'update'
    this.payload = payload
    return this
  }
  delete() {
    this.op = 'delete'
    return this
  }
  eq(column: string, value: unknown) {
    this.filters[column] = value
    return this
  }
  order(column: string, options?: { ascending?: boolean }) {
    this.sort = { column, ascending: options?.ascending ?? true }
    return this
  }
  range(from: number, to: number) {
    this.slice = [from, to]
    return this
  }
  single() {
    this.one = true
    return this
  }
  maybeSingle() {
    return this.single()
  }

  private run() {
    if (this.op !== 'select') {
      db.writes.push({ table: this.table, op: this.op, payload: structuredClone(this.payload), filters: { ...this.filters } })
    }
    const failure = failures.findIndex((f) => f.table === this.table && f.op === this.op)
    if (failure !== -1) return { data: null, error: { message: failures.splice(failure, 1)[0].message } }

    const matches = (row: Row) => Object.entries(this.filters).every(([key, value]) => row[key] === value)
    let result: Row[]
    if (this.op === 'insert') {
      result = [this.payload!].flat().map((row) => ({ id: crypto.randomUUID(), created_at: new Date().toISOString(), ...row }))
      tables[this.table].push(...result)
    } else {
      result = tables[this.table].filter(matches)
      if (this.op === 'update') result.forEach((row) => Object.assign(row, this.payload))
      if (this.op === 'delete') tables[this.table] = tables[this.table].filter((row) => !matches(row))
    }
    if (this.sort) {
      const { column, ascending } = this.sort
      result = [...result].sort((a, b) => ((a[column] as number) > (b[column] as number) ? 1 : -1) * (ascending ? 1 : -1))
    }
    if (this.slice) result = result.slice(this.slice[0], this.slice[1] + 1)
    return { data: structuredClone(this.one ? (result[0] ?? null) : result), error: null }
  }

  then<A = { data: unknown; error: { message: string } | null }, B = never>(
    onFulfilled?: ((value: { data: unknown; error: { message: string } | null }) => A | PromiseLike<A>) | null,
    onRejected?: ((reason: unknown) => B | PromiseLike<B>) | null,
  ) {
    return Promise.resolve(this.run()).then(onFulfilled, onRejected)
  }
}

type AuthResult = Promise<{ data: unknown; error: { message: string } | null }>
type AuthListener = (event: string, session: unknown) => void

/** Replaced with fresh `vi.fn()`s before each test by `setup.ts`. */
export interface FakeAuth {
  getSession: () => AuthResult
  onAuthStateChange: (listener: AuthListener) => { data: { subscription: { unsubscribe: () => void } } }
  signOut: (options?: { scope: string }) => AuthResult
  signInWithPassword: (input: unknown) => AuthResult
  signInWithOtp: (input: unknown) => AuthResult
  resetPasswordForEmail: (email: string, options: unknown) => AuthResult
}

export const fakeSupabase = {
  from: (table: Table) => new Query(table),
  channel() {
    let listener: (() => void) | undefined
    const channel = {
      on(_type: string, _filter: unknown, callback: () => void) {
        listener = callback
        return channel
      },
      subscribe() {
        if (listener) listeners.add(listener)
        return channel
      },
      stop: () => listener && listeners.delete(listener),
    }
    return channel
  },
  removeChannel(channel: { stop: () => void }) {
    channel.stop()
    return Promise.resolve('ok')
  },
  auth: {} as FakeAuth,
}
