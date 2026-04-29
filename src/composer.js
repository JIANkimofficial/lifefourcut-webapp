const STRIP_CELL_WIDTH = 900
const GRID_CELL_WIDTH = 520
const FRAME_COLOR = '#111827'
const PAPER_COLOR = '#ffffff'
const MUTED_COLOR = '#6b7280'

export async function compose(frames, layout) {
  if (layout === 'grid') {
    return composeGrid(frames)
  }

  return composeAdaptiveStrip(frames)
}

function composeAdaptiveStrip(frames) {
  const { columns, rows } = getAdaptiveLayout(frames.length)
  return composeFramed(frames, { columns, rows })
}

function composeGrid(frames) {
  const columns = getGridColumns(frames.length)
  const rows = Math.ceil(frames.length / columns)
  return composeFramed(frames, { columns, rows })
}

function composeFramed(frames, { columns, rows }) {
  const cellWidth = columns === 1 ? STRIP_CELL_WIDTH : GRID_CELL_WIDTH
  const cellHeight = Math.round(cellWidth * 4 / 3)
  const gap = Math.round(cellWidth * 0.045)
  const border = Math.round(cellWidth * 0.08)
  const labelHeight = columns === 1 ? 140 : 90
  const canvas = document.createElement('canvas')

  canvas.width = columns * cellWidth + (columns - 1) * gap + border * 2
  canvas.height = rows * cellHeight + (rows - 1) * gap + border * 2 + labelHeight

  const ctx = canvas.getContext('2d')
  drawPaper(ctx, canvas, border)

  frames.forEach((frame, index) => {
    const col = index % columns
    const row = Math.floor(index / columns)
    const x = border + col * (cellWidth + gap)
    const y = border + row * (cellHeight + gap)
    drawCover(ctx, frame, x, y, cellWidth, cellHeight)
  })

  drawLabel(ctx, canvas, labelHeight, frames.length)
  return canvas
}

function drawPaper(ctx, canvas, border) {
  ctx.fillStyle = PAPER_COLOR
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = FRAME_COLOR
  ctx.fillRect(border * 0.45, border * 0.45, canvas.width - border * 0.9, canvas.height - border * 0.9)
  ctx.fillStyle = PAPER_COLOR
  ctx.fillRect(border, border, canvas.width - border * 2, canvas.height - border * 2)
}

function drawLabel(ctx, canvas, labelHeight, frameCount) {
  const fontStack = '-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'

  ctx.fillStyle = FRAME_COLOR
  ctx.font = `800 ${Math.round(labelHeight * 0.28)}px ${fontStack}`
  ctx.textAlign = 'center'
  ctx.fillText('LOCAL LIFE4CUTS', canvas.width / 2, canvas.height - labelHeight * 0.48)

  ctx.fillStyle = MUTED_COLOR
  ctx.font = `600 ${Math.round(labelHeight * 0.18)}px ${fontStack}`
  ctx.fillText(`${frameCount} CUTS · ${new Date().toLocaleDateString('ko-KR')}`, canvas.width / 2, canvas.height - labelHeight * 0.2)
}

function drawCover(ctx, image, x, y, width, height) {
  const sourceRatio = image.width / image.height
  const targetRatio = width / height
  let sx = 0
  let sy = 0
  let sw = image.width
  let sh = image.height

  if (sourceRatio > targetRatio) {
    sw = image.height * targetRatio
    sx = (image.width - sw) / 2
  } else {
    sh = image.width / targetRatio
    sy = (image.height - sh) / 2
  }

  ctx.drawImage(image, sx, sy, sw, sh, x, y, width, height)
}

function getAdaptiveLayout(frameCount) {
  if (frameCount <= 4) return { columns: 1, rows: frameCount }
  if (frameCount <= 8) return { columns: 2, rows: Math.ceil(frameCount / 2) }
  if (frameCount <= 12) return { columns: 3, rows: Math.ceil(frameCount / 3) }
  return { columns: 4, rows: Math.ceil(frameCount / 4) }
}

function getGridColumns(frameCount) {
  if (frameCount <= 8) return 2
  if (frameCount <= 12) return 3
  return 4
}
