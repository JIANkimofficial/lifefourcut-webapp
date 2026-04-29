export function download(canvas, format) {
  const mime    = format === 'png' ? 'image/png' : 'image/jpeg'
  const ext     = format === 'png' ? 'png' : 'jpg'
  const quality = format === 'png' ? undefined : 0.92
  const filename = `lifefourcut_${timestamp()}.${ext}`

  canvas.toBlob(blob => {
    if (!blob) return

    const url = URL.createObjectURL(blob)
    const a   = document.createElement('a')
    a.href     = url
    a.download = filename
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, mime, quality)
}

function timestamp() {
  const d = new Date()
  const pad = n => String(n).padStart(2, '0')
  return (
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}` +
    `_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  )
}
