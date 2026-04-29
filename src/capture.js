const DEFAULT_SHOTS = 4
const DEFAULT_COUNTDOWN = 3   // 초

export class CaptureSequence {
  constructor({ camera, shotCount = DEFAULT_SHOTS, countdown = DEFAULT_COUNTDOWN, onCountdown, onShot, onComplete }) {
    this.camera      = camera
    this.shotCount   = clampShotCount(shotCount)
    this.countdown   = Math.max(1, Number(countdown) || DEFAULT_COUNTDOWN)
    this.onCountdown = onCountdown  // (n, shotIndex) => void
    this.onShot      = onShot       // (dataUrl, shotIndex) => void
    this.onComplete  = onComplete   // (dataUrls) => void
    this.running     = false
  }

  async start() {
    if (this.running) return
    this.running = true

    const results = []

    for (let i = 0; i < this.shotCount; i++) {
      await this._countdown(i)
      const dataUrl = this.camera.captureFrame()
      results.push(dataUrl)
      this.onShot(dataUrl, i)
    }

    this.running = false
    this.onComplete(results)
  }

  _countdown(shotIndex) {
    return new Promise(resolve => {
      let n = this.countdown
      this.onCountdown(n, shotIndex)

      const tick = setInterval(() => {
        n--
        if (n <= 0) {
          clearInterval(tick)
          this.onCountdown(0, shotIndex)  // 0 = 촬영 신호
          resolve()
        } else {
          this.onCountdown(n, shotIndex)
        }
      }, 1000)
    })
  }
}

function clampShotCount(value) {
  const n = Number(value) || DEFAULT_SHOTS
  return Math.min(16, Math.max(4, n))
}
