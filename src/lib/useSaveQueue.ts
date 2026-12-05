import { useRef, useState } from 'react'
import { friendlyError } from './errors'

export interface SaveOp {
  cardId: string
  /** Which parts of the card this write changes. */
  touches: string[]
  run: () => Promise<void>
}

interface Failure extends SaveOp {
  message: string
}

/**
 * Runs database writes and remembers the ones that fail until they're retried or dismissed.
 * `resync` reloads the server's state, so the screen shows what was really saved.
 */
export function useSaveQueue(resync: () => Promise<void>) {
  const failed = useRef<Failure[]>([])
  const [failures, setFailures] = useState<Failure[]>([])
  const [retrying, setRetrying] = useState(false)

  const update = (next: Failure[]) => {
    failed.current = next
    setFailures(next)
  }

  const attempt = async (op: SaveOp): Promise<boolean> => {
    try {
      await op.run()
      return true
    } catch (e) {
      update([...failed.current, { ...op, message: friendlyError(e) }])
      return false
    }
  }

  const save = (op: SaveOp) => {
    // A newer change replaces older failed ones it fully covers, so Retry can't bring back stale values.
    update(failed.current.filter((f) => f.cardId !== op.cardId || !f.touches.every((t) => op.touches.includes(t))))
    void attempt(op).then((ok) => {
      if (!ok) void resync()
    })
  }

  const retry = async () => {
    const queue = failed.current
    update([])
    setRetrying(true)
    // One at a time, in the original order: later changes may depend on earlier ones.
    for (const op of queue) await attempt(op)
    await resync()
    setRetrying(false)
  }

  return { failures, retrying, save, retry, dismiss: () => update([]) }
}
