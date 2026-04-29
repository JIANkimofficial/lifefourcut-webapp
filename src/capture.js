const DEFAULT_SHOTS = 4
const DEFAULT_COUNTDOWN = 3

export class CaptureSequence {
  constructor({ camera, shotCount = DEFAULT_SHOTS, countdown = DEFAULT_COUNTDOWN, onCountdown, onShot, onComplete }) {
    this.camera      = camera
    this.shotCount   = clampShotCount(shotCount)
    this.countdown   = Math.max(1, Number(countdown) || DEFAULT_COUNTDOWN)
    this.onCountdown = onCountdown
    this.onShot      = onShot
    this.onComplete  = onComplete
    this.running     = false
  }

  async start() {
    if (this.running) return
    this.running = true

    const results = []

    try {
      for (let i = 0; i < this.shotCount; i++) {
        await this._countdown(i)
        const frame = await this.camera.captureFrame()
        results.push(frame)
        this.onShot?.(frame, i)
      }

      await this.onComplete?.(results)
    } finally {
      this.running = false
    }
  }

  _countdown(shotIndex) {
    return new Promise(resolve => {
      let n = this.countdown
      this.onCountdown?.(n, shotIndex)

      const tick = setInterval(() => {
        n--
        if (n <= 0) {
          clearInterval(tick)
          this.onCountdown?.(0, shotIndex)
          resolve()
        } else {
          this.onCountdown?.(n, shotIndex)
        }
      }, 1000)
    })
  }
}

function clampShotCount(value) {
  const n = Number(value) || DEFAULT_SHOTS
  return Math.min(16, Math.max(4, n))
}
