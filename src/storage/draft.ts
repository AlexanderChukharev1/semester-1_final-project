// Черновик формы в localStorage. R4.
import { isRecord } from '../domain/validation.ts'

const STORAGE_KEY = 'museum-routes.draft:defense'

export interface Draft {
  itemId: string | null
  name: string
  email: string
  quantity: string
  comment: string
}

function isDraft(value: unknown): value is Draft {
  return (
    isRecord(value) &&
    (value.itemId === null ||
      (typeof value.itemId === 'string' && value.itemId.length > 0)) &&
    typeof value.name === 'string' &&
    typeof value.email === 'string' &&
    typeof value.quantity === 'string' &&
    typeof value.comment === 'string'
  )
}

export function loadDraft(): Draft | null {
  const text = localStorage.getItem(STORAGE_KEY)

  if (text === null) {
    return null
  }

  const value: unknown = JSON.parse(text)

  if (!isDraft(value)) {
    throw new Error('Некорректный формат черновика.')
  }

  return value
}

export function saveDraft(draft: Draft): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(draft))
}

export function removeDraft(): void {
  localStorage.removeItem(STORAGE_KEY)
}