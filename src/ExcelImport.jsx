import { useMemo, useRef, useState } from 'react'
import { Download, FileSpreadsheet, ImagePlus, Upload } from 'lucide-react'
import { Modal, preparePhoto } from './Editors'
import { cloudMode } from './cloud-catalog'

const key = (value) => value.trim().toLocaleLowerCase('ru-RU')
const priceOf = (value) => value.trim() ? Number(value.replace(',', '.')) : NaN
const activeValues = ['', 'да', 'нет', 'true', 'false', '1', '0']

export function ExcelImport({ catalog, onClose, onImport, busy, serverError }) {
  const [rows, setRows] = useState([])
  const [files, setFiles] = useState([])
  const [filename, setFilename] = useState('')
  const [excluded, setExcluded] = useState(new Set())
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)
  const inputRef = useRef(null)
  const imageRef = useRef(null)

  const preview = useMemo(() => {
    const fileMap = new Map(files.map(file => [key(file.name), file]))
    const names = new Set(catalog.products.map(product => key(product.name)))
    return rows.map(row => {
      const price = priceOf(row.price)
      const photoFile = row.photo ? fileMap.get(key(row.photo)) : null
      const problems = []
      if (!row.name) problems.push('Нет названия')
      if (!row.category) problems.push('Нет категории')
      if (!Number.isFinite(price) || price < 0) problems.push('Некорректная цена')
      if (!row.description) problems.push('Нет описания')
      if (!row.photos.length && !photoFile) problems.push(row.photo ? 'Не выбран файл фото: ' + row.photo : 'Нет фотографии')
      if (!activeValues.includes(key(row.active))) problems.push('Укажите Да или Нет')
      const duplicate = names.has(key(row.name))
      names.add(key(row.name))
      return { ...row, price, photoFile, problems, duplicate }
    })
  }, [rows, files, catalog.products])
  const selected = preview.filter(row => !row.problems.length && !excluded.has(row.row))

  async function loadFile(file) {
    if (!file) return
    setError(''); setRows([]); setFilename(''); setExcluded(new Set())
    if (!file.name.toLowerCase().endsWith('.xlsx') || file.size > 20 * 1024 * 1024) {
      setError('Выберите файл .xlsx размером до 20 МБ.'); return
    }
    setWorking(true)
    try {
      let data
      if (cloudMode) {
        const { readWorkbook } = await import('./browser-excel')
        data = { rows: await readWorkbook(await file.arrayBuffer()) }
      } else {
        const response = await fetch('/api/import/preview', { method: 'POST', body: file })
        data = await response.json()
        if (!response.ok) throw new Error(data.error || 'Не удалось прочитать Excel.')
      }
      const seen = new Set(catalog.products.map(product => key(product.name)))
      const skip = new Set()
      for (const row of data.rows) {
        if (seen.has(key(row.name))) skip.add(row.row)
        seen.add(key(row.name))
      }
      setExcluded(skip); setRows(data.rows); setFilename(file.name)
    } catch (err) { setError(err.message || 'Не удалось прочитать файл.') }
    finally { setWorking(false); if (inputRef.current) inputRef.current.value = '' }
  }

  function toggle(row) {
    setExcluded(current => {
      const next = new Set(current)
      if (next.has(row)) next.delete(row)
      else next.add(row)
      return next
    })
  }

  async function submit() {
    setWorking(true); setError('')
    try {
      const products = []
      for (const row of selected) {
        const photos = []
        if (row.photos.length) {
          for (const data of row.photos) {
            const blob = await (await fetch(data)).blob()
            photos.push(new File([blob], 'photo', { type: blob.type }))
          }
        } else photos.push(row.photoFile)
        const images = []
        for (const photo of photos) images.push(await preparePhoto(photo))
        products.push({
          id: crypto.randomUUID(), name: row.name, category: row.category, price: row.price,
          description: row.description, material: row.material, color: row.color,
          active: !['нет', 'false', '0'].includes(key(row.active)), image: images[0], images,
        })
      }
      await onImport(products)
    } catch (err) { setError(err.message || 'Не удалось подготовить фотографии.') }
    finally { setWorking(false) }
  }

  return <Modal title="Импорт из Excel" subtitle="Добавьте несколько товаров одним файлом" onClose={() => { if (!working && !busy) onClose() }} className="import-modal">
    <div className="import-guide">
      <FileSpreadsheet size={24}/>
      <div><strong>Начните с примера</strong><p>Заполните лист «Товары». Фото вставьте в строку товара или укажите имя отдельного файла.</p></div>
      <a className="secondary-btn" href={import.meta.env.BASE_URL + 'asta-queen-template.xlsx'} download><Download size={16}/> Скачать пример</a>
    </div>
    <div className="import-inputs">
      <button className="primary-btn" disabled={working || busy} onClick={() => inputRef.current?.click()}><Upload size={17}/> {filename ? 'Выбрать другой Excel' : 'Выбрать Excel'}</button>
      <input hidden ref={inputRef} type="file" accept=".xlsx" onChange={e => loadFile(e.target.files[0])}/>
      <button className="secondary-btn" disabled={working || busy} onClick={() => imageRef.current?.click()}><ImagePlus size={17}/> Файлы фото</button>
      <input hidden ref={imageRef} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e => { setFiles([...e.target.files]); e.target.value = '' }}/>
    </div>
    {files.length > 0 && <p className="muted">Выбрано фотографий · {files.length} <button className="text-btn" onClick={() => setFiles([])}>Убрать</button></p>}
    {filename && <div className="import-preview">
      <div className="section-title"><h3>Предпросмотр</h3><span>{selected.length} из {rows.length} выбрано</span></div>
      <p className="muted">{filename}. Новые категории будут созданы автоматически. Совпадающие названия по умолчанию пропущены.</p>
      <div className="import-rows">{preview.map(row => <label className="import-row" key={row.row}>
        <input type="checkbox" checked={!row.problems.length && !excluded.has(row.row)} disabled={!!row.problems.length || working || busy} onChange={() => toggle(row.row)}/>
        {row.photos[0] && <img src={row.photos[0]} alt=""/>}
        <span><strong>{row.name || 'Без названия'}</strong><small>Строка {row.row} · {row.category || 'Без категории'} · {row.price || '—'} BYN</small>
          {row.problems.length > 0 ? <small className="import-problem">{row.problems.join(' · ')}</small> : row.duplicate && <small>Повтор названия</small>}
        </span>
      </label>)}</div>
    </div>}
    {(error || serverError) && <p className="form-error" role="alert">{error || serverError}</p>}
    <footer className="modal-footer"><div className="footer-actions">
      <button className="secondary-btn" disabled={working || busy} onClick={onClose}>Отмена</button>
      <button className="primary-btn" disabled={!selected.length || working || busy} onClick={submit}>{working || busy ? 'Подготовка…' : 'Импортировать · ' + selected.length}</button>
    </div></footer>
  </Modal>
}
