export class Camera {
  constructor(videoEl) {
    this.video = videoEl
    this.stream = null
  }

  async start() {
    const constraints = {
      video: {
        facingMode: 'user',
        width:  { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    }

    this.stream = await navigator.mediaDevices.getUserMedia(constraints)
    this.video.srcObject = this.stream
    await this.video.play()
  }

  stop() {
    this.stream?.getTracks().forEach(t => t.stop())
    this.stream = null
    this.video.srcObject = null
  }

  // 현재 비디오 프레임을 정사각형으로 크롭한 dataURL 반환
  captureFrame() {
    const v = this.video
    const size = Math.min(v.videoWidth, v.videoHeight)
    const sx   = (v.videoWidth  - size) / 2
    const sy   = (v.videoHeight - size) / 2

    const canvas = document.createElement('canvas')
    canvas.width  = size
    canvas.height = size
    const ctx = canvas.getContext('2d')

    // 좌우 미러 (셀피 자연스럽게)
    ctx.save()
    ctx.translate(size, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(v, sx, sy, size, size, 0, 0, size, size)
    ctx.restore()

    return canvas.toDataURL('image/jpeg', 0.92)
  }

  get isReady() {
    return this.video.readyState >= 2
  }
}
