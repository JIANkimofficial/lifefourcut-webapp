const PHOTO_SIZE = 400   // 각 사진 정사각형 크기(px)
const GAP        = 6     // 사진 사이 간격(px)
const BG         = '#ffffff'

export async function compose(dataUrls, layout) {
  const images = await Promise.all(dataUrls.map(loadImage))
  const frameCount = images.length

  const canvas = document.createElement('canvas')
  const ctx    = canvas.getContext('2d')

  if (layout === 'strip') {
    canvas.width  = PHOTO_SIZE
    canvas.height = PHOTO_SIZE * frameCount + GAP * Math.max(0, frameCount - 1)
    ctx.fillStyle = BG
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    images.forEach((img, i) => {
      ctx.drawImage(img, 0, i * (PHOTO_SIZE + GAP), PHOTO_SIZE, PHOTO_SIZE)
    })
  } else {
    const columns = getGridColumns(frameCount)
    const rows = Math.ceil(frameCount / columns)
    canvas.width  = PHOTO_SIZE * columns + GAP * Math.max(0, columns - 1)
    canvas.height = PHOTO_SIZE * rows + GAP * Math.max(0, rows - 1)
    ctx.fillStyle = BG
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    images.forEach((img, i) => {
      const col = i % columns
      const row = Math.floor(i / columns)
      ctx.drawImage(img, col * (PHOTO_SIZE + GAP), row * (PHOTO_SIZE + GAP), PHOTO_SIZE, PHOTO_SIZE)
    })
  }

  return canvas
}

function getGridColumns(frameCount) {
  if (frameCount <= 8) return 2
  if (frameCount <= 12) return 3
  return 4
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload  = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}
