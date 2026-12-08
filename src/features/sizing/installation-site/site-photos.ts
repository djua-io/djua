import type { SitePhoto } from './sizing-site-draft'

export const sitePhotoLimit = 4
export const sitePhotoTypes = ['image/jpeg', 'image/png', 'image/webp']

export async function prepareSitePhoto(file: File): Promise<SitePhoto> {
  if (!sitePhotoTypes.includes(file.type)) throw new Error('Choisissez des photos JPEG, PNG ou WebP.')
  if (file.size > 15 * 1024 * 1024) throw new Error('Chaque photo doit peser 15 Mo maximum.')

  const image = await createImageBitmap(file).catch(() => {
    throw new Error(`La photo « ${file.name} » ne peut pas être lue.`)
  })
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { alpha: false })
    if (!context) throw new Error('La photo ne peut pas être préparée dans ce navigateur.')
    const scale = Math.min(1, 800 / Math.max(image.width, image.height))
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return { id: crypto.randomUUID(), name: file.name, src: canvas.toDataURL('image/jpeg', 0.72) }
  } finally {
    image.close()
  }
}
