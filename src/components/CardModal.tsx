import { useState, type FormEvent } from 'react'
import { COLUMNS, PRIORITIES, type CardData, type CardInput, type Priority, type Status } from '../types'
import { Button, Field, Input, Modal, Select, Textarea } from './ui'
import styles from './CardModal.module.css'

interface Props {
  /** Card being edited, or null when creating a new one. */
  card: CardData | null
  /** Column preselected in the form. */
  initialStatus: Status
  onSave: (input: CardInput, status: Status) => void
  onDelete?: (id: string) => void
  /** Where the card sits in its column, for moving it without dragging. */
  order?: { index: number; count: number; sortedByHand: boolean; move: (step: -1 | 1) => void }
  onClose: () => void
}

export function CardModal({ card, initialStatus, onSave, onDelete, order, onClose }: Props) {
  const [title, setTitle] = useState(card?.title ?? '')
  const [description, setDescription] = useState(card?.description ?? '')
  const [priority, setPriority] = useState<Priority>(card?.priority ?? 'Medium')
  const [dueDate, setDueDate] = useState(card?.dueDate ?? '')

  const [status, setStatus] = useState<Status>(initialStatus)
  // Compared with the values the form opened with, so a live update elsewhere doesn't count as an edit.
  const [initial] = useState({ title, description, priority, dueDate, status })
  const dirty =
    title !== initial.title ||
    description !== initial.description ||
    priority !== initial.priority ||
    dueDate !== initial.dueDate ||
    status !== initial.status

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSave({ title: title.trim(), description: description.trim(), priority, dueDate }, status)
  }

  return (
    <Modal title={card ? 'Edit card' : 'New card'} size="md" showClose dirty={dirty} onClose={onClose}>
      <form className={styles.form} onSubmit={submit}>
        <Field label="Name">
          <Input
            data-autofocus
            value={title}
            onChange={(e) => {
              const { value } = e.target
              // `required` accepts spaces, but the name is trimmed on save and can't be blank.
              e.target.setCustomValidity(value && !value.trim() ? 'Enter a name, not just spaces.' : '')
              setTitle(value)
            }}
            placeholder="Enter card name..."
            required
            maxLength={120}
          />
        </Field>
        <Field label="Description" labelStyle="caps">
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add a description..."
            maxLength={2000}
          />
        </Field>
        <div className={styles.pair}>
          <Field label="Column" labelStyle="caps">
            <Select compact value={status} onChange={(e) => setStatus(e.target.value as Status)}>
              {COLUMNS.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Priority" labelStyle="caps">
            <Select compact value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Due Date" labelStyle="caps">
            <Input compact type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
          </Field>
        </div>

        {/* Hidden once another column is picked, and in the Archive, which has a fixed order. */}
        {order && status === initialStatus && status !== 'done' && (
          <div className={styles.order}>
            {order.sortedByHand ? (
              <>
                <span role="status">
                  Position {order.index + 1} of {order.count}
                </span>
                {/* aria-disabled keeps focus on the button when the card reaches either end */}
                <Button variant="link" aria-disabled={order.index === 0} onClick={() => order.index > 0 && order.move(-1)}>
                  Move up
                </Button>
                <Button
                  variant="link"
                  aria-disabled={order.index === order.count - 1}
                  onClick={() => order.index < order.count - 1 && order.move(1)}
                >
                  Move down
                </Button>
              </>
            ) : (
              <span>To reorder cards, set Sort to “My order”.</span>
            )}
          </div>
        )}

        <div className={styles.footer}>
          {card && onDelete ? (
            <Button variant="danger-text" onClick={() => onDelete(card.id)}>
              Delete card
            </Button>
          ) : (
            <span />
          )}
          <div className={styles.actions}>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
