import ExcelJS from 'exceljs'
import { createRequire } from 'node:module'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const storeRequire = createRequire(resolve('..', 'Asta Queen', 'package.json'))
const sharp = storeRequire('sharp')
const image = await sharp(resolve('..', 'Asta Queen', 'public', 'images', 'brand.webp')).resize(360, 240, { fit: 'cover' }).jpeg({ quality: 82 }).toBuffer()
const workbook = new ExcelJS.Workbook()
const sheet = workbook.addWorksheet('Товары')
sheet.columns = [
  { header: 'Название', key: 'name', width: 31 },
  { header: 'Категория', key: 'category', width: 20 },
  { header: 'Цена, BYN', key: 'price', width: 16 },
  { header: 'Описание', key: 'description', width: 48 },
  { header: 'Фото', key: 'photo', width: 28 },
  { header: 'Материал', key: 'material', width: 25 },
  { header: 'Цвет', key: 'color', width: 20 },
  { header: 'На витрине', key: 'active', width: 18 },
]
sheet.addRow(['Подвеска «Пример»', 'Подвески', 75, 'Авторская подвеска с цветами.', '', 'Эпоксидная смола', 'Шампань', 'Да'])
sheet.getRow(2).height = 105
sheet.getRow(1).height = 30
sheet.getRow(1).eachCell(cell => {
  cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF76583E' } }
  cell.alignment = { vertical: 'middle' }
})
sheet.views = [{ state: 'frozen', ySplit: 1 }]
sheet.getColumn(3).numFmt = '0.00'
const id = workbook.addImage({ buffer: image, extension: 'jpeg' })
sheet.addImage(id, { tl: { col: 4, row: 1 }, ext: { width: 145, height: 100 }, editAs: 'oneCell' })
const guide = workbook.addWorksheet('Инструкция')
guide.getColumn(1).width = 110
for (const line of [
  'Импорт товаров · Admin Asta Queen',
  'Заполняйте лист «Товары»: одна строка — один товар. Первая строка содержит заголовки.',
  'Обязательны название, категория, цена в BYN, описание и фотография.',
  'Замените пример во второй строке или удалите его вместе с фотографией.',
  'Фото можно вставить поверх ячейки в столбце E. Верхний левый угол фото должен находиться в строке товара.',
  'Другой вариант — напишите в столбце «Фото» имя файла (например, pendant.jpg) и выберите этот файл при импорте.',
  'Материал, цвет и «На витрине» необязательны. Для видимости укажите Да или Нет, по умолчанию Да.',
  'Новые категории будут созданы при импорте. Проверьте строки перед сохранением.',
]) guide.addRow([line])
guide.getRow(1).font = { bold: true, size: 15 }
await writeFile(resolve('public', 'asta-queen-template.xlsx'), Buffer.from(await workbook.xlsx.writeBuffer()))
