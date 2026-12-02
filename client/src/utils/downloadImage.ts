export async function downloadImage(
  url: string,
  imageId: string,
): Promise<void> {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(
      `Failed to download image: ${response.status}`,
    )
  }

  const blob = await response.blob()
  const objectUrl = URL.createObjectURL(blob)

  const extension =
    blob.type.split('/')[1]?.split(';')[0] || 'jpg'

  const link = document.createElement('a')

  link.href = objectUrl
  link.download = `photo-${imageId}.${extension}`

  document.body.appendChild(link)
  link.click()
  link.remove()

  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl)
    }, 1000)
}