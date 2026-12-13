// Фильтры в sessionStorage. R3, R4.
import type { Filters } from '../domain/catalog.ts'
import { isCategoryFilter } from '../domain/catalog.ts'
import { isRecord } from '../domain/validation.ts'

const STORAGE_KEY = 'museum-routes.filters'

function isFilters(value: unknown): value is Filters {
  return (
    isRecord(value) &&
    typeof value.search === 'string' &&
    isCategoryFilter(value.category)
  )
}

export function loadFilters(): Filters | null {
  const text = sessionStorage.getItem(STORAGE_KEY)

  if (text === null) {
    return null
  }

  const value: unknown = JSON.parse(text)

  if (!isFilters(value)) {
    throw new Error('Некорректный формат фильтров.')
  }

  return value
}

export function saveFilters(filters: Filters): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(filters))
}