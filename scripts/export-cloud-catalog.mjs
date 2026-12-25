import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve, extname, basename } from 'node:path'

const store = resolve(process.argv[2] || '../Asta Queen')
const catalog = JSON.parse(await readFile(resolve(store, 'src/catalog.json'), 'utf8'))
if (!Array.isArray(catalog.categories) || !Array.isArray(catalog.products)) {
  throw new Error('Некорректный каталог')
}
const output = resolve('work', 'cloud-export-' + new Date().toISOString().replace(/[:.]/g, '-'))
const photosDir = resolve(output, 'photos')
await mkdir(photosDir, { recursive: true })
const exported = []
for (const [index, product] of catalog.products.entries()) {
  const sources = product.images?.length ? product.images : product.image ? [product.image] : []
  const photos = []
  for (const [photoIndex, source] of sources.entries()) {
    let bytes, extension
    const inline = source.match(/^data:image\/(webp|png|jpeg);base64,([A-Za-z0-9+/=]+)$/)
    if (inline) {
      extension = inline[1] === 'jpeg' ? 'jpg' : inline[1]
      bytes = Buffer.from(inline[2], 'base64')
    } else {
      if (!/^[a-z0-9-]+$/.test(source)) throw new Error('Неизвестный формат фото товара ' + product.name)
      const path = resolve(store, 'public/images', source + '.webp')
      bytes = await readFile(path)
      extension = extname(path).slice(1)
    }
    const filename = 'product-' + (index + 1) + '-photo-' + (photoIndex + 1) + '.' + extension
    await writeFile(resolve(photosDir, filename), bytes)
    photos.push('photos/' + filename)
  }
  const { image: _image, images: _images, ...fields } = product
  exported.push({ ...fields, photos })
}
await writeFile(resolve(output, 'catalog.json'), JSON.stringify({ categories: catalog.categories, products: exported }, null, 2) + '\n')
console.log('Готово: ' + basename(output))
console.log('Категорий: ' + catalog.categories.length + ', товаров: ' + exported.length)
