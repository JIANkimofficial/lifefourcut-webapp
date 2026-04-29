import { Camera }          from './camera.js'
import { CaptureSequence } from './capture.js'
import { compose }         from './composer.js'
import { download }        from './downloader.js'

// ── DOM refs ─────────────────────────────────────────────
const screenCamera  = document.getElementById('screen-camera')
const screenResult  = document.getElementById('screen-result')
const video         = document.getElementById('video')
const startBtn      = document.getElementById('start-btn')
const retakeBtn     = document.getElementById('retake-btn')
const downloadBtn   = document.getElementById('download-btn')
const retryBtn      = document.getElementById('retry-btn')
const shotCountSel  = document.getElementById('shot-count')
const permError     = document.getElementById('permission-error')
const permErrorText = document.getElementById('permission-error-text')
const countdownOvl  = document.getElementById('countdown-overlay')
const countdownNum  = document.getElementById('countdown-number')
const flash         = document.getElementById('flash')
const progressText  = document.getElementById('progress-text')
const progressDots  = document.getElementById('progress-dots')
const resultCanvas  = document.getElementById('result-canvas')
const layoutBtns    = document.querySelectorAll('[data-layout]')
const formatBtns    = document.querySelectorAll('[data-format]')

// ── State ─────────────────────────────────────────────────
const camera    = new Camera(video)
let capturedUrls = []
let composedCanvas = null
let layout = 'strip'
let format = 'png'

// ── Init ──────────────────────────────────────────────────
initCamera()
renderDots(getShotCount())

shotCountSel.addEventListener('change', () => {
  renderDots(getShotCount())
  progressText.textContent = ''
})

async function initCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    showPermError('이 브라우저는 카메라를 지원하지 않습니다.\niOS 14.5 이상의 Safari가 필요합니다.')
    return
  }

  try {
    await camera.start()
    permError.classList.add('hidden')
    startBtn.disabled = false
  } catch (err) {
    startBtn.disabled = true
    if (err.name === 'NotAllowedError') {
      showPermError('카메라 권한이 거부되었습니다.\n설정 → Safari → 카메라 → 허용')
    } else if (err.name === 'NotFoundError') {
      showPermError('카메라를 찾을 수 없습니다.')
    } else if (err.name === 'NotReadableError') {
      showPermError('카메라가 다른 앱에서 사용 중입니다.')
    } else {
      showPermError(`카메라 오류: ${err.message}`)
    }
  }
}

// iOS Safari: 탭 복귀 시 스트림 재연결
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !camera.stream?.active) {
    initCamera()
  }
})

// ── 촬영 시작 ─────────────────────────────────────────────
startBtn.addEventListener('click', async () => {
  if (!camera.isReady) return

  const shotCount = getShotCount()
  startBtn.disabled = true
  shotCountSel.disabled = true
  resetDots()

  const seq = new CaptureSequence({
    camera,
    shotCount,
    countdown: 3,
    onCountdown(n, shotIndex) {
      if (n === 0) {
        // 촬영 순간
        countdownOvl.classList.add('hidden')
        triggerFlash()
      } else {
        countdownNum.textContent = n
        countdownOvl.classList.remove('hidden')
      }
    },
    onShot(dataUrl, shotIndex) {
      activateDot(shotIndex)
      progressText.textContent = `${shotIndex + 1} / ${shotCount} 촬영 완료`
    },
    async onComplete(urls) {
      capturedUrls = urls
      progressText.textContent = ''
      startBtn.disabled = false
      shotCountSel.disabled = false
      await showResult()
    },
  })

  try {
    await seq.start()
  } finally {
    startBtn.disabled = false
    shotCountSel.disabled = false
  }
})

// ── 결과 화면 ─────────────────────────────────────────────
async function showResult() {
  composedCanvas = await compose(capturedUrls, layout)
  renderResultCanvas()
  showScreen('result')
}

function renderResultCanvas() {
  const src = composedCanvas
  resultCanvas.width  = src.width
  resultCanvas.height = src.height
  resultCanvas.getContext('2d').drawImage(src, 0, 0)
}

async function recompose() {
  composedCanvas = await compose(capturedUrls, layout)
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
  capturedUrls = []
  composedCanvas = null
  resetDots()
  progressText.textContent = ''
  showScreen('camera')
})

// ── 재시도 ────────────────────────────────────────────────
retryBtn.addEventListener('click', () => {
  permError.classList.add('hidden')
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
    if (i < index)  d.classList.add('done')
    if (i === index) d.classList.add('active')
  })
}

function getShotCount() {
  return Math.min(16, Math.max(4, Number(shotCountSel.value) || 4))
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
