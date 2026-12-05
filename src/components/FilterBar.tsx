import { useEffect, useRef } from 'react'
import { PRIORITIES, type Priority } from '../types'
import { announce } from '../lib/announce'
import { isFiltering, NO_FILTER, type CardFilter } from '../lib/filter'
import { SORTS, type Sort } from '../lib/sort'
import { Button, Input, Select } from './ui'
import styles from './FilterBar.module.css'

interface Props {
  filter: CardFilter
  shown: number
  total: number
  sort: Sort
  onChange: (filter: CardFilter) => void
  onSortChange: (sort: Sort) => void
}

export function FilterBar({ filter, shown, total, sort, onChange, onSortChange }: Props) {
  const filtering = isFiltering(filter)
  const wasFiltering = useRef(false)
  const searchBox = useRef<HTMLDivElement>(null)

  // Read out the result count once typing pauses.
  useEffect(() => {
    if (!filtering && !wasFiltering.current) return
    const t = setTimeout(() => {
      wasFiltering.current = filtering
      announce(filtering ? `Showing ${shown} of ${total} cards` : `Filters cleared. Showing all ${total} cards`)
    }, 500)
    return () => clearTimeout(t)
  }, [filtering, filter, shown, total])

  const clear = () => {
    onChange(NO_FILTER)
    searchBox.current?.querySelector('input')?.focus() // this button is about to disappear
  }

  return (
    <div className={styles.bar} role="search">
      <div className={styles.search} ref={searchBox}>
        <Input
          compact
          type="search"
          aria-label="Search cards"
          placeholder="Search cards by keyword..."
          value={filter.query}
          onChange={(e) => onChange({ ...filter, query: e.target.value })}
        />
      </div>
      <div className={styles.priority}>
        <Select
          compact
          aria-label="Filter by priority"
          value={filter.priority}
          onChange={(e) => onChange({ ...filter, priority: e.target.value as Priority | 'all' })}
        >
          <option value="all">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </Select>
      </div>
      <div className={styles.priority}>
        <Select compact aria-label="Sort cards" value={sort} onChange={(e) => onSortChange(e.target.value as Sort)}>
          {SORTS.map((s) => (
            <option key={s.id} value={s.id}>
              Sort: {s.label}
            </option>
          ))}
        </Select>
      </div>
      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={filter.overdueOnly}
          onChange={(e) => onChange({ ...filter, overdueOnly: e.target.checked })}
        />
        Overdue only
      </label>
      {filtering && (
        <>
          <span className={styles.count}>
            Showing {shown} of {total}
          </span>
          <Button variant="link" onClick={clear}>
            Clear filters
          </Button>
        </>
      )}
    </div>
  )
}
