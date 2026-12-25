import { cloudClient, cloudMode } from './cloud-catalog'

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
