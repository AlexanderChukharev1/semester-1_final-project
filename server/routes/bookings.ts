import { randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Booking } from '../../src/models/types.ts'
import { calculateRemaining } from '../../src/domain/availability.ts'
import { validateNewBooking, validateCancellation } from '../../src/domain/validation.ts'
import { readItems, readBookings, writeBookings } from '../storage.ts'
import { HttpError, readJson, sendJson } from '../http.ts'

export async function routeBookings(
  req: IncomingMessage,
  res: ServerResponse,
  pathname: string,
): Promise<void> {
  if (pathname === '/api/bookings') {
    if (req.method === 'GET') {
      const bookings = await readBookings()

      bookings.sort((a, b) => b.createdAt.localeCompare(a.createdAt))

      sendJson(res, 200, bookings)
      return
    }

    if (req.method === 'POST') {
      const input = validateNewBooking(await readJson(req), 3)

      const items = await readItems()
      const item = items.find(item => item.id === input.itemId)

      if (!item) {
        throw new HttpError(404, 'NOT_FOUND', 'Экскурсия не найдена.')
      }

      const bookings = await readBookings()
      const remaining = calculateRemaining(item, bookings)

      if (input.quantity > remaining) {
        throw new HttpError(
          409,
          'CAPACITY_EXCEEDED',
          `Недостаточно свободных мест. Доступно: ${remaining}.`,
        )
      }

      const booking: Booking = {
        ...input,
        id: randomUUID(),
        status: 'active',
        createdAt: new Date().toISOString(),
      }

      await writeBookings([...bookings, booking])

      sendJson(res, 201, booking)
      return
    }

    res.setHeader('Allow', 'GET, POST')
    throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'Доступны методы GET и POST.')
  }

  const match = /^\/api\/bookings\/([^/]+)$/.exec(pathname)

  if (match) {
    if (req.method !== 'PATCH') {
      res.setHeader('Allow', 'PATCH')
      throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'Доступен только метод PATCH.')
    }

    const id = decodeURIComponent(match[1])

    validateCancellation(await readJson(req))

    const bookings = await readBookings()
    const index = bookings.findIndex(booking => booking.id === id)

    if (index === -1) {
      throw new HttpError(404, 'NOT_FOUND', 'Заявка не найдена.')
    }

    const booking = bookings[index]

    if (booking.status === 'cancelled') {
      sendJson(res, 200, booking)
      return
    }

    const updated: Booking = {
      ...booking,
      status: 'cancelled',
    }

    bookings[index] = updated

    await writeBookings(bookings)

    sendJson(res, 200, updated)
    return
  }

  throw new HttpError(404, 'NOT_FOUND', 'Маршрут не найден.')
}