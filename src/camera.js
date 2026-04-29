export function getCameraEnvironment() {
  return {
    isSecureContext: window.isSecureContext,
    hasMediaDevices: Boolean(navigator.mediaDevices?.getUserMedia),
  }
}

export function explainCameraError(error) {
  const { isSecureContext, hasMediaDevices } = getCameraEnvironment()

  if (!isSecureContext || !hasMediaDevices) {
    return '카메라 API를 사용할 수 없습니다. HTTPS 또는 localhost에서 접속했는지 확인하세요. iPhone에서는 일반 LAN IP HTTP 접속이 실패할 수 있습니다.'
  }

  switch (error?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return '카메라 권한이 거부되었습니다. 브라우저/사이트 설정에서 카메라 권한을 허용한 뒤 다시 시도하세요.'
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return '카메라 장치를 찾을 수 없습니다.'
    case 'NotReadableError':
    case 'TrackStartError':
      return '카메라를 열 수 없습니다. 다른 앱이 카메라를 사용 중인지 확인하세요.'
    case 'OverconstrainedError':
      return '요청한 카메라 조건을 만족할 수 없습니다. 기본 카메라 조건으로 다시 시도하세요.'
    default:
      return `카메라를 시작하지 못했습니다. ${error?.message || '알 수 없는 오류'}`
  }
}

export class Camera {
  constructor(videoEl) {
    this.video = videoEl
    this.stream = null
  }

  async start() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(explainCameraError())
    }

    this.stop()

    try {
      this.stream = await navigator.mediaDevices.getUserMedia(preferredConstraints())
    } catch (primaryError) {
      if (primaryError?.name !== 'OverconstrainedError') {
        throw primaryError
      }

      this.stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
    }

    this.video.srcObject = this.stream
    await this.video.play()
  }

  stop() {
    this.stream?.getTracks().forEach(track => track.stop())
    this.stream = null
    this.video.srcObject = null
  }

  async captureFrame() {
    const width = this.video.videoWidth || 1280
    const height = this.video.videoHeight || 720
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')

    ctx.save()
    ctx.translate(width, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(this.video, 0, 0, width, height)
    ctx.restore()

    if ('createImageBitmap' in window) {
      return createImageBitmap(canvas)
    }

    return canvas
  }

  get isReady() {
    return Boolean(this.stream?.active) && this.video.readyState >= 2
  }
}

function preferredConstraints() {
  return {
    video: {
      facingMode: 'user',
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
    audio: false,
  }
}
