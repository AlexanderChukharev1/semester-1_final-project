// HTTP-клиент. R3, R5, R8; проверка U4.
import type {
  Booking,
  ItemWithRemaining,
  NewBooking,
} from '../models/types.ts'
import {
  isRecord,
  isValidQuantity,
  isValidEmail,
} from '../domain/validation.ts'

export class ApiError extends Error {
  constructor(
    publicKind: 'http' | 'network' | 'response',
    message: string,
    status = 0,
    code = '',
  ) {
    super(message)
    this.kind = publicKind
    this.status = status
    this.code = code
  }

  readonly kind: 'http' | 'network' | 'response'
  readonly status: number
  readonly code: string
}

function isItem(value: unknown): value is ItemWithRemaining {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.title === 'string' &&
    (value.category === 'architecture' ||
      value.category === 'objects' ||
      value.category === 'city-history') &&
    typeof value.description === 'string' &&
    typeof value.feature === 'string' &&
    typeof value.capacity === 'number' &&
    Number.isInteger(value.capacity) &&
    value.capacity >= 3 &&
    value.capacity <= 20 &&
    typeof value.remaining === 'number' &&
    Number.isInteger(value.remaining) &&
    value.remaining >= 0 &&
    value.remaining <= value.capacity
  )
}

function isBooking(value: unknown): value is Booking {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.itemId === 'string' &&
    value.itemId.length > 0 &&
    typeof value.name === 'string' &&
    value.name.length >= 2 &&
    value.name.length <= 60 &&
    typeof value.email === 'string' &&
    isValidEmail(value.email) &&
    isValidQuantity(value.quantity) &&
    typeof value.comment === 'string' &&
    value.comment.length <= 200 &&
    (value.status === 'active' || value.status === 'cancelled') &&
    typeof value.createdAt === 'string' &&
    Number.isFinite(Date.parse(value.createdAt))
  )
}

function isItemArray(value: unknown): value is ItemWithRemaining[] {
  return Array.isArray(value) && value.every(isItem)
}

function isBookingArray(value: unknown): value is Booking[] {
  return Array.isArray(value) && value.every(isBooking)
}

async function request<T>(
  path: string,
  check: (value: unknown) => value is T,
  options?: RequestInit,
): Promise<T> {
  let response: Response

  try {
    response = await fetch(`/api${path}`, options)
  } catch {
    throw new ApiError(
      'network',
      'Нет соединения с сервером. Проверьте подключение.',
    )
  }

  if (!response.ok) {
    let body: unknown

    try {
      body = await response.json()
    } catch {
      body = null
    }

    if (
      isRecord(body) &&
      isRecord(body.error) &&
      typeof body.error.code === 'string' &&
      typeof body.error.message === 'string'
    ) {
      throw new ApiError(
        'http',
        body.error.message,
        response.status,
        body.error.code,
      )
    }

    throw new ApiError(
      'http',
      `Ошибка HTTP: ${response.status}.`,
      response.status,
    )
  }

  let value: unknown

  try {
    value = await response.json()
  } catch {
    throw new ApiError(
      'response',
      'Сервер вернул некорректный JSON.',
      response.status,
    )
  }

  if (!check(value)) {
    throw new ApiError(
      'response',
      'Ответ сервера не соответствует формату данных.',
      response.status,
    )
  }

  return value
}

export function getItems(): Promise<ItemWithRemaining[]> {
  return request('/items', isItemArray)
}

export function getItem(id: string): Promise<ItemWithRemaining> {
  return request(`/items/${encodeURIComponent(id)}`, isItem)
}

export function getBookings(): Promise<Booking[]> {
  return request('/bookings', isBookingArray)
}

export function createBooking(input: NewBooking): Promise<Booking> {
  return request('/bookings', isBooking, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  })
}

export function cancelBooking(id: string): Promise<Booking> {
  return request(`/bookings/${encodeURIComponent(id)}`, isBooking, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      status: 'cancelled',
    }),
  })
}