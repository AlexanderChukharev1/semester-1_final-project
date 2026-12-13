import type { IncomingMessage, ServerResponse } from 'node:http'
import { withRemaining } from '../../src/domain/availability.ts'
import { readItems, readBookings } from '../storage.ts'
import { HttpError, sendJson } from '../http.ts'

export async function routeItems(
  req: IncomingMessage,
  res: ServerResponse,
  pathname: string,
): Promise<void> {
  if (pathname === '/api/items') {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET')
      throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'Доступен только метод GET.')
    }

    const items = await readItems()
    const bookings = await readBookings()

    sendJson(res, 200, items.map(item => withRemaining(item, bookings)))
    return
  }

  const match = /^\/api\/items\/([^/]+)$/.exec(pathname)

  if (match) {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET')
      throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'Доступен только метод GET.')
    }

    const id = decodeURIComponent(match[1])
    const items = await readItems()
    const item = items.find(item => item.id === id)

    if (!item) {
      throw new HttpError(404, 'NOT_FOUND', 'Экскурсия не найдена.')
    }

    const bookings = await readBookings()

    sendJson(res, 200, withRemaining(item, bookings))
    return
  }

  throw new HttpError(404, 'NOT_FOUND', 'Маршрут не найден.')
}