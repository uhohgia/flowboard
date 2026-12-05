import { PRIORITIES, type Priority } from '../types'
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
  return (
    <div className={styles.bar} role="search">
      <div className={styles.search}>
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
      {isFiltering(filter) && (
        <>
          <span className={styles.count} role="status">
            Showing {shown} of {total}
          </span>
          <Button variant="link" onClick={() => onChange(NO_FILTER)}>
            Clear filters
          </Button>
        </>
      )}
    </div>
  )
}
