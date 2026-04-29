import { Camera, explainCameraError, getCameraEnvironment } from './camera.js'
import { CaptureSequence } from './capture.js'
import { compose } from './composer.js'
import { download } from './downloader.js'

// ── DOM refs ─────────────────────────────────────────────
const screenCamera   = document.getElementById('screen-camera')
const screenResult   = document.getElementById('screen-result')
const video          = document.getElementById('video')
const cameraStartBtn = document.getElementById('camera-start-btn')
const startBtn       = document.getElementById('start-btn')
const retakeBtn      = document.getElementById('retake-btn')
const downloadBtn    = document.getElementById('download-btn')
const retryBtn       = document.getElementById('retry-btn')
const shotCountSel   = document.getElementById('shot-count')
const timerSel       = document.getElementById('timer-seconds')
const permError      = document.getElementById('permission-error')
const permErrorText  = document.getElementById('permission-error-text')
const secureStatus   = document.getElementById('secure-status')
const cameraApiStatus = document.getElementById('camera-api-status')
const environmentHelp = document.getElementById('environment-help')
const countdownOvl   = document.getElementById('countdown-overlay')
const countdownNum   = document.getElementById('countdown-number')
const flash          = document.getElementById('flash')
const progressText   = document.getElementById('progress-text')
const progressDots   = document.getElementById('progress-dots')
const resultCanvas   = document.getElementById('result-canvas')
const layoutBtns     = document.querySelectorAll('[data-layout]')
const formatBtns     = document.querySelectorAll('[data-format]')

// ── State ─────────────────────────────────────────────────
const camera = new Camera(video)
let capturedFrames = []
let composedCanvas = null
let layout = 'strip'
let format = 'png'
let isShooting = false

// ── Init ──────────────────────────────────────────────────
updateEnvironmentStatus()
renderDots(getShotCount())
progressText.textContent = '카메라를 시작하세요.'

shotCountSel.addEventListener('change', () => {
  renderDots(getShotCount())
  progressText.textContent = camera.isReady ? '촬영 준비 완료' : '카메라를 시작하세요.'
})

cameraStartBtn.addEventListener('click', initCamera)

async function initCamera() {
  updateEnvironmentStatus()
  hidePermError()
  cameraStartBtn.disabled = true
  progressText.textContent = '카메라를 여는 중...'

  try {
    await camera.start()
    hidePermError()
    startBtn.disabled = false
    progressText.textContent = '촬영 준비 완료'
  } catch (err) {
    startBtn.disabled = true
    showPermError(explainCameraError(err))
    progressText.textContent = '카메라 시작 실패'
  } finally {
    cameraStartBtn.disabled = false
    updateEnvironmentStatus()
  }
}

function updateEnvironmentStatus() {
  const { isSecureContext, hasMediaDevices } = getCameraEnvironment()

  secureStatus.textContent = isSecureContext ? 'OK' : '필요'
  secureStatus.dataset.status = isSecureContext ? 'ok' : 'bad'
  cameraApiStatus.textContent = hasMediaDevices ? 'OK' : '사용 불가'
  cameraApiStatus.dataset.status = hasMediaDevices ? 'ok' : 'bad'

  if (!isSecureContext || !hasMediaDevices) {
    environmentHelp.textContent = '카메라 API는 HTTPS 또는 localhost 같은 secure context에서 동작합니다. iPhone 실기기는 HTTPS 터널이나 신뢰된 로컬 인증서를 사용하세요.'
  } else {
    environmentHelp.textContent = '카메라 사용 가능 환경입니다. iPhone 실기기 테스트는 HTTPS 접속 여부를 확인하세요.'
  }
}

// iOS Safari: 탭 복귀 시 스트림 재연결
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && camera.stream && !camera.stream.active) {
    initCamera()
  }
})

window.addEventListener('beforeunload', () => {
  camera.stop()
  disposeFrames(capturedFrames)
})

// ── 촬영 시작 ─────────────────────────────────────────────
startBtn.addEventListener('click', async () => {
  if (!camera.isReady || isShooting) return

  const shotCount = getShotCount()
  isShooting = true
  startBtn.disabled = true
  cameraStartBtn.disabled = true
  shotCountSel.disabled = true
  timerSel.disabled = true
  resetDots()
  disposeFrames(capturedFrames)
  capturedFrames = []

  const seq = new CaptureSequence({
    camera,
    shotCount,
    countdown: getTimerSeconds(),
    onCountdown(n) {
      if (n === 0) {
        countdownOvl.classList.add('hidden')
        triggerFlash()
      } else {
        countdownNum.textContent = n
        countdownOvl.classList.remove('hidden')
      }
    },
    onShot(_frame, shotIndex) {
      activateDot(shotIndex)
      progressText.textContent = `${shotIndex + 1} / ${shotCount} 촬영 완료`
    },
    async onComplete(frames) {
      capturedFrames = frames
      progressText.textContent = '포토스트립 생성 중...'
      await showResult()
    },
  })

  try {
    await seq.start()
  } catch (err) {
    showPermError(err?.message || '촬영 중 오류가 발생했습니다.')
    progressText.textContent = '촬영 실패'
  } finally {
    isShooting = false
    startBtn.disabled = !camera.isReady
    cameraStartBtn.disabled = false
    shotCountSel.disabled = false
    timerSel.disabled = false
  }
})

// ── 결과 화면 ─────────────────────────────────────────────
async function showResult() {
  composedCanvas = await compose(capturedFrames, layout)
  renderResultCanvas()
  progressText.textContent = ''
  showScreen('result')
}

function renderResultCanvas() {
  const src = composedCanvas
  resultCanvas.width  = src.width
  resultCanvas.height = src.height
  resultCanvas.getContext('2d').drawImage(src, 0, 0)
}

async function recompose() {
  if (!capturedFrames.length) return
  composedCanvas = await compose(capturedFrames, layout)
  renderResultCanvas()
}

// ── 레이아웃 전환 ─────────────────────────────────────────
layoutBtns.forEach(btn => {
  btn.addEventListener('click', async () => {
    layout = btn.dataset.layout
    layoutBtns.forEach(b => b.classList.toggle('active', b === btn))
    await recompose()
  })
})

// ── 포맷 전환 ─────────────────────────────────────────────
formatBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    format = btn.dataset.format
    formatBtns.forEach(b => b.classList.toggle('active', b === btn))
  })
})

// ── 다운로드 ──────────────────────────────────────────────
downloadBtn.addEventListener('click', () => {
  if (composedCanvas) download(composedCanvas, format)
})

// ── 다시 촬영 ─────────────────────────────────────────────
retakeBtn.addEventListener('click', () => {
  composedCanvas = null
  resetDots()
  progressText.textContent = camera.isReady ? '촬영 준비 완료' : '카메라를 시작하세요.'
  showScreen('camera')
})

// ── 재시도 ────────────────────────────────────────────────
retryBtn.addEventListener('click', () => {
  hidePermError()
  initCamera()
})

// ── 유틸 ─────────────────────────────────────────────────
function showScreen(name) {
  screenCamera.classList.toggle('active', name === 'camera')
  screenCamera.classList.toggle('hidden', name !== 'camera')
  screenResult.classList.toggle('active', name === 'result')
  screenResult.classList.toggle('hidden', name !== 'result')
}

function showPermError(msg) {
  permErrorText.textContent = msg
  permError.classList.remove('hidden')
}

function hidePermError() {
  permError.classList.add('hidden')
}

function triggerFlash() {
  flash.classList.remove('hidden')
  flash.classList.add('flashing')
  setTimeout(() => {
    flash.classList.add('hidden')
    flash.classList.remove('flashing')
  }, 300)
}

function resetDots() {
  progressDots.querySelectorAll('.dot').forEach(d => d.classList.remove('active', 'done'))
}

function activateDot(index) {
  progressDots.querySelectorAll('.dot').forEach((d, i) => {
    d.classList.toggle('done', i < index)
    d.classList.toggle('active', i === index)
  })
}

function getShotCount() {
  return Math.min(16, Math.max(4, Number(shotCountSel.value) || 4))
}

function getTimerSeconds() {
  return Math.max(1, Number(timerSel.value) || 3)
}

function renderDots(count) {
  progressDots.innerHTML = ''
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('span')
    dot.className = 'dot'
    dot.dataset.index = String(i)
    progressDots.appendChild(dot)
  }
}

function disposeFrames(frames) {
  frames.forEach(frame => frame?.close?.())
}
