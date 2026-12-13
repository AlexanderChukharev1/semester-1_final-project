import { createServer } from 'node:http'
import { config } from './config.ts'
import { routeItems } from './routes/items.ts'
import { routeBookings } from './routes/bookings.ts'
import { routeStatic } from './static.ts'
import { HttpError, sendJson } from './http.ts'
import { ValidationError } from '../src/domain/validation.ts'
import { readItems, readBookings } from './storage.ts'

const server = createServer((req, res) => {
  void (async () => {
    try {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1:3001')

      try {
        decodeURIComponent(url.pathname)
      } catch {
        throw new HttpError(400, 'BAD_URL', 'Некорректный адрес запроса.')
      }

      if (url.pathname === '/api/items' || url.pathname.startsWith('/api/items/')) {
        await routeItems(req, res, url.pathname)
        return
      }

      if (url.pathname === '/api/bookings' || url.pathname.startsWith('/api/bookings/')) {
        await routeBookings(req, res, url.pathname)
        return
      }

      if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
        throw new HttpError(404, 'NOT_FOUND', 'Маршрут не найден.')
      }

      await routeStatic(req, res, url.pathname)
    } catch (error) {
      if (res.destroyed || res.writableEnded) return

      if (error instanceof HttpError) {
        sendJson(res, error.status, {
          error: {
            code: error.code,
            message: error.message,
          },
        })
        return
      }

      if (error instanceof ValidationError) {
        sendJson(res, 400, {
          error: {
            code: 'VALIDATION_ERROR',
            message: error.message,
          },
        })
        return
      }

      console.error('Ошибка API:', error)

      sendJson(res, 500, {
        error: {
          code: 'STORAGE_ERROR',
          message: 'Не удалось выполнить операцию с данными.',
        },
      })
    }
  })()
})

server.requestTimeout = 15_000

server.on('error', (error) => {
  console.error('API не запущен. Проверьте, свободен ли порт.', error.message)
  process.exitCode = 1
})

try {
  await readItems()
  await readBookings()
} catch (error) {
  console.error('Ошибка инициализации данных:', error)
}

server.listen(config.port, config.host, () => {
  console.log(`Приложение: http://${config.host}:${config.port}`)
  console.log(`API: http://${config.host}:${config.port}/api`)
  console.log('После правок server/ остановите процесс Ctrl+C и запустите снова.')
})