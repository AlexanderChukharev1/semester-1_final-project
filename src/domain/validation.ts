// Проверка входных данных. R4, R6, R8; проверки U2–U3.
import type { NewBooking } from '../models/types.ts'

export const MIN_QUANTITY = 1
export const MAX_QUANTITY = 5
export const MAX_COMMENT_LENGTH = 200

const bookingFields = ['itemId', 'name', 'email', 'quantity', 'comment']

export type BookingField =
  | 'itemId'
  | 'name'
  | 'email'
  | 'quantity'
  | 'comment'

export class ValidationError extends Error {}

export class BookingFieldError extends ValidationError {
  readonly field: BookingField

  constructor(field: BookingField, message: string) {
    super(message)
    this.field = field
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isValidQuantity(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= MIN_QUANTITY &&
    value <= MAX_QUANTITY
  )
}

export function isValidEmail(value: string): boolean {
  return value.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export function parseFormQuantity(value: unknown): number {
  if (typeof value !== 'string' || !/^\d+$/.test(value.trim())) {
    throw new BookingFieldError(
      'quantity',
      'Введите целое количество мест.',
    )
  }

  const quantity = Number(value.trim())

  if (!isValidQuantity(quantity)) {
    throw new BookingFieldError(
      'quantity',
      `Количество мест: от ${MIN_QUANTITY} до ${MAX_QUANTITY}.`,
    )
  }

  return quantity
}

export function validateNewBooking(
  value: unknown,
  maxQuantity = MAX_QUANTITY,
): NewBooking & { comment: string } {
  if (!isRecord(value)) {
    throw new ValidationError('Ожидается объект заявки.')
  }

  if (Object.keys(value).some(key => !bookingFields.includes(key))) {
    throw new ValidationError('Заявка содержит неизвестные поля.')
  }

  const { itemId, name, email, quantity, comment } = value

  if (typeof itemId !== 'string' || itemId.trim() === '') {
    throw new BookingFieldError(
      'itemId',
      'Выберите экскурсию.',
    )
  }

  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) {
    throw new BookingFieldError(
      'name',
      'Имя должно содержать от 2 до 60 символов.',
    )
  }

  if (typeof email !== 'string' || !isValidEmail(email.trim())) {
    throw new BookingFieldError(
      'email',
      'Введите корректную электронную почту.',
    )
  }

  if (!isValidQuantity(quantity) || quantity > maxQuantity) {
    throw new BookingFieldError(
      'quantity',
      `Количество мест: от ${MIN_QUANTITY} до ${MAX_QUANTITY}.`,
    )
  }

  if (Object.hasOwn(value, 'comment') && typeof comment !== 'string') {
    throw new BookingFieldError(
      'comment',
      'Комментарий должен быть строкой.',
    )
  }

  if (typeof comment === 'string' && comment.length > MAX_COMMENT_LENGTH) {
    throw new BookingFieldError(
      'comment',
      `Комментарий должен содержать не более ${MAX_COMMENT_LENGTH} символов.`,
    )
  }

  return {
    itemId,
    name: name.trim(),
    email: email.trim(),
    quantity,
    comment: typeof comment === 'string' ? comment : '',
  }
}

export function validateCancellation(value: unknown): void {
  if (!isRecord(value) || Object.keys(value).length !== 1 || value.status !== 'cancelled') {
    throw new ValidationError('Разрешена только отмена заявки.')
  }
}