import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Trash2, Star, X, Upload } from 'lucide-react'

export const photoUrl = (image) => !image ? '' : /^(data:|https:\/\/)/.test(image) ? image : '/api/images/' + encodeURIComponent(image)

export function Modal({ title, subtitle, onClose, children, className = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => { if (dialog.open) dialog.close() }
  }, [])
  return <dialog ref={ref} className={'modal ' + className} onCancel={(event) => { event.preventDefault(); onClose() }} onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <div className="modal-inner">
      <header className="modal-header">
        <div><p className="eyebrow">Admin Asta Queen</p><h2>{title}</h2>{subtitle && <p className="muted">{subtitle}</p>}</div>
        <button type="button" className="icon-btn" aria-label="Закрыть" onClick={onClose}><X size={20}/></button>
      </header>
      {children}
    </div>
  </dialog>
}

export async function preparePhoto(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Выберите JPG, PNG или WebP.')
  if (file.size > 12 * 1024 * 1024) throw new Error('Размер фотографии должен быть до 12 МБ.')
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1500 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/webp', 0.84)
}

export function ProductEditor({ product, categories, onClose, onSave, onDelete, busy, serverError }) {
  const [form, setForm] = useState(() => ({
    id: product?.id || crypto.randomUUID(),
    name: product?.name || '',
    category: product?.category || categories[0] || '',
    price: product ? String(product.price) : '',
    description: product?.description || '',
    material: product?.material || '',
    color: product?.color || '',
    active: product?.active !== false,
    images: product?.images?.length ? [...product.images] : product?.image ? [product.image] : [],
  }))
  const [error, setError] = useState('')
  const [processing, setProcessing] = useState(false)
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef(null)
  const change = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  async function addPhotos(files) {
    setError('')
    if (form.images.length + files.length > 6) { setError('Можно добавить до 6 фотографий.'); return }
    setProcessing(true)
    try {
      const images = await Promise.all([...files].map(preparePhoto))
      setForm((current) => ({ ...current, images: [...current.images, ...images].slice(0, 6) }))
    } catch (err) { setError(err.message || 'Не удалось прочитать фотографию.') }
    finally { setProcessing(false); if (fileRef.current) fileRef.current.value = '' }
  }

  function submit(event) {
    event.preventDefault()
    const price = Number(form.price.replace(',', '.'))
    if (!form.name.trim() || !form.category || !form.price.trim() || !Number.isFinite(price) || price < 0) {
      setError('Заполните название, категорию и корректную цену.'); return
    }
    if (!form.images.length) { setError('Добавьте хотя бы одну фотографию.'); return }
    onSave({ ...form, name: form.name.trim(), price, description: form.description.trim(), material: form.material.trim(), color: form.color.trim(), image: form.images[0] })
  }

  return <Modal title={product ? 'Редактировать товар' : 'Новый товар'} subtitle="Информация и фотографии для витрины" onClose={onClose} className="product-modal">
    <form onSubmit={submit}>
      <div className="form-grid">
        <label className="full">Название товара<input autoFocus value={form.name} onChange={(e) => change('name', e.target.value)} placeholder="Например, Серьги «Цветение»" maxLength={120}/></label>
        <label>Категория<select value={form.category} onChange={(e) => change('category', e.target.value)}><option value="" disabled>Выберите категорию</option>{categories.map((name) => <option key={name}>{name}</option>)}</select></label>
        <label>Цена, BYN<input type="number" min="0" step="0.01" value={form.price} onChange={(e) => change('price', e.target.value)} placeholder="0.00"/></label>
        <label>Материал<input value={form.material} onChange={(e) => change('material', e.target.value)} placeholder="Эпоксидная смола"/></label>
        <label>Цвет<input value={form.color} onChange={(e) => change('color', e.target.value)} placeholder="Шампань"/></label>
        <label className="full">Описание<textarea rows="4" value={form.description} onChange={(e) => change('description', e.target.value)} placeholder="Расскажите об особенностях украшения"/></label>
      </div>
      <section className="photo-section">
        <div className="section-title"><h3>Фотографии</h3><span>{form.images.length} / 6</span></div>
        <p className="muted">Первое фото отображается в каталоге.</p>
        <div className="photo-grid">
          {form.images.map((image, index) => <div className="photo-tile" key={index}>
            <img src={photoUrl(image)} alt={'Фото ' + (index + 1)}/>
            <div className="photo-actions">
              {index === 0 ? <span className="cover-label"><Star size={12}/> Обложка</span> : <button type="button" aria-label="Сделать обложкой" onClick={() => change('images', [image, ...form.images.filter((_, i) => i !== index)])}><Star size={15}/></button>}
              <button type="button" aria-label={'Удалить фото ' + (index + 1)} onClick={() => change('images', form.images.filter((_, i) => i !== index))}><X size={15}/></button>
            </div>
          </div>)}
        </div>
        {form.images.length < 6 && <button type="button" className={'upload-zone' + (dragging ? ' dragging' : '')} disabled={processing} onClick={() => fileRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); if (!processing) addPhotos(e.dataTransfer.files) }}>
          {processing ? <Upload size={20}/> : <ImagePlus size={20}/>}<span>{processing ? 'Подготовка фото…' : 'Добавить фотографии'}</span><small>JPG, PNG, WebP · до 12 МБ</small>
        </button>}
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => addPhotos(e.target.files)}/>
      </section>
      <label className="switch-row"><input type="checkbox" checked={form.active} onChange={(e) => change('active', e.target.checked)}/><span>Показывать на витрине</span></label>
      {(error || serverError) && <p className="form-error" role="alert">{error || serverError}</p>}
      <footer className="modal-footer">
        {product && <button type="button" className="danger-btn" onClick={() => onDelete(product)} disabled={busy}><Trash2 size={16}/> Удалить</button>}
        <div className="footer-actions"><button type="button" className="secondary-btn" onClick={onClose}>Отмена</button><button className="primary-btn" disabled={busy || processing}>{busy ? 'Сохранение…' : 'Сохранить товар'}</button></div>
      </footer>
    </form>
  </Modal>
}

export function CategoryEditor({ category, categories, onClose, onSave, busy, serverError }) {
  const [name, setName] = useState(category || '')
  const [error, setError] = useState('')
  function submit(event) {
    event.preventDefault()
    const value = name.trim()
    if (!value) { setError('Введите название категории.'); return }
    if (categories.some((item) => item !== category && item.toLowerCase() === value.toLowerCase())) {
      setError('Такая категория уже существует.'); return
    }
    onSave(value)
  }
  return <Modal title={category ? 'Изменить категорию' : 'Новая категория'} onClose={onClose} className="small-modal">
    <form onSubmit={submit}>
      <label>Название категории<input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Например, Серьги"/></label>
      {(error || serverError) && <p className="form-error" role="alert">{error || serverError}</p>}
      <footer className="modal-footer"><div className="footer-actions"><button type="button" className="secondary-btn" onClick={onClose}>Отмена</button><button className="primary-btn" disabled={busy}>Сохранить</button></div></footer>
    </form>
  </Modal>
}

export function ConfirmDelete({ title, text, onClose, onConfirm, busy, serverError }) {
  return <Modal title={title} onClose={onClose} className="small-modal">
    <p className="muted">{text}</p>
    {serverError && <p className="form-error" role="alert">{serverError}</p>}
    <footer className="modal-footer"><div className="footer-actions"><button className="secondary-btn" onClick={onClose}>Отмена</button><button className="delete-confirm" onClick={onConfirm} disabled={busy}>Удалить</button></div></footer>
  </Modal>
}

