import { cloudClient, cloudMode, SUPABASE_URL } from './cloud-catalog'

export const cloudPhotosEnabled = cloudMode || import.meta.env.VITE_CLOUD_PHOTOS_ENABLED === 'true'
export async function storePhoto(image) {
  if (!cloudPhotosEnabled || !image.startsWith('data:')) return image
  const blob = await (await fetch(image)).blob()
  const extension = blob.type === 'image/png' ? 'png' : blob.type === 'image/jpeg' ? 'jpg' : 'webp'
  const path = crypto.randomUUID() + '.' + extension
  const bucket = cloudClient().storage.from('product-photos')
  const { error } = await bucket.upload(path, blob, { contentType: blob.type })
  if (error) throw new Error('Не удалось загрузить фото в Supabase.')
  return bucket.getPublicUrl(path).data.publicUrl
}
export async function storeProductPhotos(product) {
  const images = []
  for (const image of product.images) images.push(await storePhoto(image))
  return { ...product, images, image: images[0] }
}

function catalogPhotoUrls(catalog) {
  return new Set(
    (catalog?.products || []).flatMap((product) => [
      product.image,
      ...(product.images || []),
    ]).filter((image) => typeof image === 'string' && image),
  )
}

function productPhotoPath(publicUrl) {
  try {
    const url = new URL(publicUrl)
    const prefix = '/storage/v1/object/public/product-photos/'
    if (url.origin !== SUPABASE_URL || !url.pathname.startsWith(prefix)) return null
    return decodeURIComponent(url.pathname.slice(prefix.length))
  } catch {
    return null
  }
}

export async function removeUnreferencedPhotos(previousCatalog, nextCatalog) {
  if (!cloudPhotosEnabled) return

  const remainingPhotos = catalogPhotoUrls(nextCatalog)
  const paths = [...catalogPhotoUrls(previousCatalog)]
    .filter((image) => !remainingPhotos.has(image))
    .map(productPhotoPath)
    .filter(Boolean)

  if (!paths.length) return

  const { error } = await cloudClient().storage.from('product-photos').remove([...new Set(paths)])
  if (error) throw new Error('Каталог сохранён, но удаление фото из Supabase не завершилось.')
}
