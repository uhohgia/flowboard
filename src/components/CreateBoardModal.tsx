import { useState, type FormEvent } from 'react'
import { friendlyError } from '../lib/errors'
import { Alert, Button, Field, Input, Modal, ModalActions } from './ui'
import styles from './CreateBoardModal.module.css'

interface Props {
  onCreate: (name: string) => Promise<void>
  onClose: () => void
}

export function CreateBoardModal({ onCreate, onClose }: Props) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await onCreate(name.trim())
    } catch (err) {
      setError(`The board couldn’t be created. ${friendlyError(err)}`)
      setBusy(false)
    }
  }

  return (
    <Modal title="Create board" dirty={name.trim() !== ''} onClose={onClose}>
      <form className={styles.form} onSubmit={(e) => void submit(e)}>
        <Field label="Board name">
          <Input
            data-autofocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Product Roadmap"
            required
            maxLength={80}
          />
        </Field>
        {error && <Alert tone="error">{error}</Alert>}
        <ModalActions>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy || !name.trim()}>
            Create
          </Button>
        </ModalActions>
      </form>
    </Modal>
  )
}
