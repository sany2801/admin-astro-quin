function encodeImage(buffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(binary)
}


const text = (value) => {
  if (value == null) return ''
  if (typeof value !== 'object') return String(value).trim()
  if (value.richText) return value.richText.map(part => part.text).join('').trim()
  if ('result' in value) return text(value.result)
  if ('text' in value) return text(value.text)
  return ''
}

export async function readWorkbook(buffer) {
  const { default: ExcelJS } = await import('exceljs/dist/exceljs.min.js')
  const workbook = new ExcelJS.Workbook()
  try { await workbook.xlsx.load(buffer) } catch { throw new Error('Не удалось прочитать файл. Используйте формат .xlsx.') }
  const sheet = workbook.getWorksheet('Товары') || workbook.worksheets[0]
  if (!sheet) throw new Error('В файле нет листов.')
  if (sheet.rowCount > 501) throw new Error('За один раз можно импортировать до 500 строк.')
  const headers = new Map()
  sheet.getRow(1).eachCell((cell, col) => headers.set(text(cell.value).toLowerCase().replace(/\s+/g, ' '), col))
  const column = (...names) => names.map(name => headers.get(name)).find(Boolean)
  const cols = {
    name: column('название', 'название товара'),
    category: column('категория'),
    price: column('цена, byn', 'цена'),
    description: column('описание'),
    photo: column('фото', 'картинка', 'фотография'),
    material: column('материал'), color: column('цвет'), active: column('на витрине'),
  }
  if (!cols.name || !cols.category || !cols.price || !cols.description || !cols.photo) {
    throw new Error('Не найдены обязательные столбцы. Скачайте пример и сохраните его заголовки.')
  }
  const images = new Map()
  for (const drawing of sheet.getImages()) {
    const row = Math.floor(drawing.range.tl.nativeRow) + 1
    const image = workbook.getImage(drawing.imageId)
    if (!image?.buffer || !['jpeg', 'png'].includes(image.extension)) continue
    const data = 'data:image/' + image.extension + ';base64,' + encodeImage(image.buffer)
    images.set(row, [...(images.get(row) || []), data].slice(0, 6))
  }
  const rows = []
  for (let index = 2; index <= sheet.rowCount; index++) {
    const row = sheet.getRow(index)
    const get = key => cols[key] ? text(row.getCell(cols[key]).value) : ''
    const values = { name: get('name'), category: get('category'), price: get('price'), description: get('description'), photo: get('photo'), material: get('material'), color: get('color'), active: get('active') }
    const photos = images.get(index) || []
    if (!Object.values(values).some(Boolean) && !photos.length) continue
    rows.push({ row: index, ...values, photos })
  }
  if (!rows.length) throw new Error('В файле нет строк с товарами.')
  return rows
}

