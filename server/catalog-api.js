import { readFile, writeFile, rename } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'

const adminRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function send(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(value))
}

function validate(catalog) {
  if (!catalog || !Array.isArray(catalog.categories) || !Array.isArray(catalog.products)) throw new Error('Некорректный каталог')
  const categories = catalog.categories
  if (categories.some((name) => typeof name !== 'string' || !name.trim()) || new Set(categories).size !== categories.length) {
    throw new Error('Названия категорий должны быть заполнены и уникальны')
  }
  const ids = new Set()
  for (const product of catalog.products) {
    if (!product || typeof product.id !== 'string' || ids.has(product.id) || !/^[a-z0-9-]+$/.test(product.id)) throw new Error('Некорректный идентификатор товара')
    ids.add(product.id)
    if (typeof product.name !== 'string' || !product.name.trim() || !categories.includes(product.category)) throw new Error('Укажите название и категорию товара')
    if (typeof product.price !== 'number' || !Number.isFinite(product.price) || product.price < 0) throw new Error('Укажите корректную цену')
    if (!Array.isArray(product.images) || product.images.some((image) =>
      typeof image !== 'string' || !(/^[a-z0-9-]+$/.test(image) || /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(image) || /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/product-photos\/[a-zA-Z0-9._/-]+$/.test(image)))) {
      throw new Error('Некорректное изображение')
    }
  }
}

export function catalogApi(storefrontDirectory) {
  const storefront = storefrontDirectory ? resolve(storefrontDirectory) : resolve(adminRoot, '..', 'Asta Queen')
  const catalogPath = resolve(storefront, 'src', 'catalog.json')
  const imagesPath = resolve(storefront, 'public', 'images')

  return {
    name: 'local-catalog-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = new URL(req.url, 'http://localhost').pathname
        if (!path.startsWith('/api/')) return next()
        try {
          if (path === '/api/import/preview' && req.method === 'POST') {
            const chunks = []
            let size = 0
            for await (const chunk of req) {
              size += chunk.length
              if (size > 20 * 1024 * 1024) return send(res, 413, { error: 'Размер Excel должен быть до 20 МБ.' })
              chunks.push(chunk)
            }
            const { readWorkbook } = await import('./excel-import.js')
            return send(res, 200, { rows: await readWorkbook(Buffer.concat(chunks)) })
          }
          if (path === '/api/catalog' && req.method === 'GET') {
            return send(res, 200, JSON.parse(await readFile(catalogPath, 'utf8')))
          }
          if (path === '/api/catalog' && req.method === 'PUT') {
            const chunks = []
            let size = 0
            for await (const chunk of req) {
              size += chunk.length
              if (size > 32 * 1024 * 1024) return send(res, 413, { error: 'Слишком большой каталог' })
              chunks.push(chunk)
            }
            const catalog = JSON.parse(Buffer.concat(chunks).toString('utf8'))
            validate(catalog)
            const temporary = catalogPath + '.' + randomUUID() + '.tmp'
            await writeFile(temporary, JSON.stringify(catalog, null, 2) + '\n', 'utf8')
            await rename(temporary, catalogPath)
            return send(res, 200, catalog)
          }
          const match = path.match(/^\/api\/images\/([a-z0-9-]+)$/)
          if (match && req.method === 'GET') {
            const image = await readFile(resolve(imagesPath, match[1] + '.webp'))
            res.writeHead(200, { 'Content-Type': 'image/webp' })
            return res.end(image)
          }
          return send(res, 404, { error: 'Не найдено' })
        } catch (error) {
          const message = error.code === 'ENOENT'
            ? 'Каталог магазина не найден. Проверьте расположение Asta Queen.'
            : error.message
          return send(res, error.code === 'ENOENT' ? 404 : 400, { error: message })
        }
      })
    },
  }
}

