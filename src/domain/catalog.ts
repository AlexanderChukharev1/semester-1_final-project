import type {
  Category,
  ItemWithRemaining,
} from '../models/types.ts'

export type CategoryFilter = Category | 'all'

export interface Filters {
  search: string
  category: CategoryFilter
}

export const categoryNames: Record<Category, string> = {
  architecture: 'Архитектура',
  objects: 'Музейные предметы',
  'city-history': 'История города',
}

export function isCategoryFilter(value: unknown): value is CategoryFilter {
  return (
    value === 'all' ||
    value === 'architecture' ||
    value === 'objects' ||
    value === 'city-history'
  )
}

export function filterItems(
  items: ItemWithRemaining[],
  filters: Filters,
): ItemWithRemaining[] {
  const search = filters.search.trim().toLowerCase()

  return items.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(search) || 
    item.description.toLowerCase().includes(search)

    const matchesCategory =
      filters.category === 'all' ||
      item.category === filters.category

    return matchesSearch && matchesCategory
  })
}