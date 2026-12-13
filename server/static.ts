import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import type {
  IncomingMessage,
  ServerResponse,
} from 'node:http'

import { HttpError } from './http.ts'
import { isRecord } from '../src/domain/validation.ts'

const distDir = fileURLToPath(
  new URL('../dist/', import.meta.url),
)

const mimeTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
}

export async function routeStatic(
  req: IncomingMessage,
  res: ServerResponse,
  pathname: string,
): Promise<void> {
  const path = decodeURIComponent(pathname)

  let relativePath: string

  if (path === '/' || path === '/index.html') {
    relativePath = 'index.html'
  } else if (/^\/assets\/[a-zA-Z0-9_.-]+$/.test(path)) {
    const name = path.slice('/assets/'.length)

    if (name === '.' || name === '..') {
      throw new HttpError(404, 'NOT_FOUND', 'Ресурс не найден.')
    }

    relativePath = `assets/${name}`
  } else {
    throw new HttpError(404, 'NOT_FOUND', 'Ресурс не найден.')
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD')

    throw new HttpError(
      405,
      'METHOD_NOT_ALLOWED',
      'Доступны методы GET и HEAD.',
    )
  }

  const file = join(distDir, relativePath)
  let content: Buffer

  try {
    content = await readFile(file)
  } catch (error) {
    if (isRecord(error) && error.code === 'ENOENT') {
      throw new HttpError(
        404,
        'NOT_FOUND',
        'Ресурс не найден. Проверьте наличие сборки dist.',
      )
    }

    throw new HttpError(
      500,
      'STATIC_ERROR',
      'Не удалось прочитать ресурс приложения.',
    )
  }

  const contentType =
    mimeTypes[extname(file)] ?? 'application/octet-stream'

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': content.length,
    'Cache-Control': 'no-cache',
  })

  if (req.method === 'HEAD') {
    res.end()
    return
  }

  res.end(content)
}