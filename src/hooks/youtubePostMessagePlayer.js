import { youtubeMusic } from '../data/birthdayData'

const YT_PM_ORIGINS = /^https:\/\/([\w-]+\.)?youtube\.com$/

export const PM_PLAYER_STATE = {
  UNSTARTED: -1,
  ENDED: 0,
  PLAYING: 1,
  PAUSED: 2,
  BUFFERING: 3,
  CUED: 5,
}

function parseMessageData(raw) {
  if (raw == null) return null
  if (typeof raw === 'object') return raw
  if (typeof raw !== 'string') return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function buildYouTubeEmbedSrc({ autoplay = 0, mute = 1, start = 0 } = {}) {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://fordhruv.dpdns.org'
  const params = new URLSearchParams({
    enablejsapi: '1',
    origin,
    playsinline: '1',
    controls: '0',
    disablekb: '1',
    rel: '0',
    modestbranding: '1',
    iv_load_policy: '3',
    fs: '0',
    autoplay: String(autoplay),
    mute: String(mute),
    start: String(Math.max(0, Math.floor(start))),
    loop: '1',
    playlist: youtubeMusic.videoId,
  })
  if (typeof window !== 'undefined' && window.location?.href) {
    params.set('widget_referrer', window.location.href)
  }
  return `https://www.youtube.com/embed/${youtubeMusic.videoId}?${params.toString()}`
}

/**
 * YouTube via embed iframe + postMessage (no iframe_api script).
 * Instagram in-app browsers block iframe_api but often allow embed iframes.
 */
export function createPostMessageYouTubePlayer(mountEl, { onStateChange, onReady, onError }) {
  if (!mountEl) throw new Error('Mount element missing')

  let iframe = null
  let playerState = PM_PLAYER_STATE.UNSTARTED
  let muted = true
  let volume = 70
  let currentTimeSec = 0
  let destroyed = false
  let readyFired = false

  function postCommand(func, args = []) {
    if (!iframe?.contentWindow) return
    try {
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*',
      )
    } catch {
      /* ignore */
    }
  }

  function postListening() {
    if (!iframe?.contentWindow) return
    try {
      iframe.contentWindow.postMessage(JSON.stringify({ event: 'listening' }), '*')
    } catch {
      /* ignore */
    }
  }

  function fireReadyOnce() {
    if (readyFired || destroyed) return
    readyFired = true
    onReady?.()
  }

  function ensureIframe() {
    if (iframe && iframe.parentElement === mountEl) return iframe
    mountEl.innerHTML = ''
    iframe = document.createElement('iframe')
    iframe.width = '200'
    iframe.height = '200'
    iframe.title = 'YouTube background player'
    iframe.setAttribute(
      'allow',
      'autoplay; encrypted-media; accelerometer; gyroscope; picture-in-picture; web-share',
    )
    iframe.setAttribute('allowfullscreen', '')
    iframe.setAttribute('playsinline', '1')
    iframe.setAttribute('webkit-playsinline', '1')
    iframe.setAttribute('referrerpolicy', 'origin')
    mountEl.appendChild(iframe)
    iframe.addEventListener('load', () => {
      if (destroyed) return
      postListening()
      postCommand('addEventListener', ['onStateChange'])
      postCommand('addEventListener', ['onReady'])
      postCommand('mute')
      postCommand('setVolume', [volume])
      window.setTimeout(fireReadyOnce, 350)
    })
    return iframe
  }

  /** Assign src synchronously — required for user-gesture autoplay in WebViews. */
  function navigateEmbed({ autoplay = 0, mute = 1, start = 0 } = {}) {
    const frame = ensureIframe()
    muted = mute === 1
    playerState = PM_PLAYER_STATE.BUFFERING
    frame.src = buildYouTubeEmbedSrc({ autoplay, mute, start })
  }

  function onWindowMessage(event) {
    if (!iframe || destroyed) return
    if (!YT_PM_ORIGINS.test(event.origin)) return

    const data = parseMessageData(event.data)
    if (!data) return

    if (data.event === 'onReady') {
      fireReadyOnce()
      return
    }

    if (data.event === 'onStateChange') {
      const next =
        typeof data.info === 'number' ? data.info : data.info?.playerState
      if (typeof next === 'number') {
        playerState = next
        onStateChange?.(playerState)
      }
      return
    }

    if (data.event === 'infoDelivery' && data.info) {
      if (typeof data.info.playerState === 'number') {
        playerState = data.info.playerState
        onStateChange?.(playerState)
      }
      if (typeof data.info.currentTime === 'number') {
        currentTimeSec = data.info.currentTime
      }
      if (typeof data.info.muted === 'boolean') muted = data.info.muted
      if (typeof data.info.volume === 'number') volume = data.info.volume
    }

    if (data.event === 'onError' && data.info != null) {
      onError?.(data.info)
    }
  }

  window.addEventListener('message', onWindowMessage)
  navigateEmbed({ autoplay: 1, mute: 1, start: 0 })

  const api = {
    mode: 'postmessage',
    playVideo() {
      postCommand('playVideo')
    },
    pauseVideo() {
      postCommand('pauseVideo')
    },
    mute() {
      muted = true
      postCommand('mute')
    },
    unMute() {
      muted = false
      postCommand('unMute')
    },
    setVolume(v) {
      volume = Math.max(0, Math.min(100, Math.round(v)))
      postCommand('setVolume', [volume])
      if (volume === 0) {
        muted = true
        postCommand('mute')
      }
    },
    isMuted() {
      return muted
    },
    getVolume() {
      return volume
    },
    getPlayerState() {
      return playerState
    },
    getPlaybackSeconds() {
      return currentTimeSec
    },
    requestCurrentTime() {
      postCommand('getCurrentTime')
    },
    getIframe() {
      return iframe
    },
    loadVideoById({ startSeconds = 0 } = {}) {
      navigateEmbed({ autoplay: 1, mute: 1, start: startSeconds })
    },
    playFromUserGesture(startSeconds = 0) {
      const start = Math.max(0, Math.floor(startSeconds))
      muted = false
      volume = 70
      postCommand('unMute')
      postCommand('setVolume', [70])
      postCommand('seekTo', [start, true])
      postCommand('playVideo')
    },
    /** Must run inside tap handler — sets iframe.src synchronously (no innerHTML reset). */
    playAudibleFromGesture(startSeconds = 0) {
      muted = false
      volume = 70
      navigateEmbed({ autoplay: 1, mute: 0, start: startSeconds })
    },
    seekTo(seconds) {
      postCommand('seekTo', [seconds, true])
    },
    destroy() {
      destroyed = true
      window.removeEventListener('message', onWindowMessage)
      if (mountEl) mountEl.innerHTML = ''
      iframe = null
    },
  }

  return api
}