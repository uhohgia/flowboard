import { useEffect, useRef, useState } from 'react'
import styles from './CardTitle.module.css'

interface Props {
  title: string
  editing: boolean
  onEditingChange: (editing: boolean) => void
  onRename: (title: string) => void
}

/** Card title that turns into a text input when clicked. Enter or blur saves, Escape cancels. */
export function CardTitle({ title, editing, onEditingChange, onRename }: Props) {
  const [draft, setDraft] = useState(title)
  // Guards against a second commit from the blur that can follow Enter or Escape.
  const open = useRef(false)

  // After Enter or Escape the input disappears, so put focus back on the title.
  const button = useRef<HTMLButtonElement>(null)
  const refocus = useRef(false)
  useEffect(() => {
    if (editing || !refocus.current) return
    refocus.current = false
    button.current?.focus()
  }, [editing])

  const start = () => {
    setDraft(title)
    open.current = true
    onEditingChange(true)
  }

  const finish = (save: boolean) => {
    if (!open.current) return
    open.current = false
    onEditingChange(false)
    const next = draft.trim()
    if (save && next && next !== title) onRename(next)
  }

  return (
    <h3 className={styles.heading}>
      {editing ? (
        <input
          className={styles.input}
          aria-label="Card title"
          autoFocus
          value={draft}
          maxLength={120}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setDraft(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          onBlur={() => finish(true)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return
            if (e.key === 'Enter' || e.key === 'Escape') {
              e.preventDefault()
              refocus.current = true
              finish(e.key === 'Enter')
            }
          }}
        />
      ) : (
        <button
          ref={button}
          type="button"
          className={styles.button}
          title="Click to rename"
          onClick={(e) => {
            e.stopPropagation() // clicking elsewhere on the card opens the full editor
            start()
          }}
        >
          {title}
        </button>
      )}
    </h3>
  )
}
