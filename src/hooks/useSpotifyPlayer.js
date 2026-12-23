import { useCallback, useEffect, useRef, useState } from 'react'
import { spotifyMusic } from '../data/birthdayData'
import { recordMusicDiag } from '../music/musicDiagnostics'
import { isAndroidDevice, isMobileBrowser } from '../utils/device'
import {
  getInAppBrowserLabel,
  isAndroidInstagramInApp,
  isInAppBrowser,
} from '../utils/inAppBrowser'

export const MUSIC_MOUNT_ID = 'spotify-music-player'
/** @deprecated use MUSIC_MOUNT_ID */
export const YOUTUBE_MOUNT_ID = MUSIC_MOUNT_ID

const LOG = '[DhruvMusic]'
const IS_DEV = import.meta.env.DEV

let initPromise = null
let embedController = null
let playerReady = false
let experienceStarted = false
let homePipelinePromise = null
let userPausedByUser = false
let userAttemptedPlayback = false
let audibleConfirmed = false
let playbackFailedInAppFlag = false
let embedFailedFlag = false
let postTapTimer = null
let lastIsPaused = true
let lastIsBuffering = false

const syncSubscribers = new Set()
const inAppLabelAtInit =
  typeof navigator !== 'undefined' ? getInAppBrowserLabel() : null

function log(...args) {
  if (IS_DEV) console.info(LOG, ...args)
}

function logWarn(...args) {
  if (IS_DEV) console.warn(LOG, ...args)
}

function emitSync(patch) {
  if (patch.embedFailed === true) embedFailedFlag = true
  if (patch.playbackFailedInApp === true) playbackFailedInAppFlag = true
  if (patch.playbackFailedInApp === false) playbackFailedInAppFlag = false
  syncSubscribers.forEach((fn) => {
    try {
      fn(patch)
    } catch {
      /* ignore */
    }
  })
}

function syncDiagnostics(extra = {}) {
  recordMusicDiag({
    audioSource: 'spotify-embed',
    playerMode: 'spotify-iframe-api',
    playerReady,
    apiStatus: window.__spotifyIFrameAPI ? 'loaded' : 'pending',
    playerState: lastIsBuffering
      ? 'BUFFERING'
      : lastIsPaused
        ? 'PAUSED'
        : 'PLAYING',
    muted: 'n/a',
    audible: !lastIsPaused && !lastIsBuffering,
    embedFailed: embedFailedFlag,
    playbackFailedInApp: playbackFailedInAppFlag,
    ...extra,
  })
}

function updatePlaybackHints() {
  if (userPausedByUser) {
    emitSync({ needsTapToPlay: false })
    return
  }
  const playing = !lastIsPaused && !lastIsBuffering
  const audible = playing
  const needsTap =
    experienceStarted &&
    !embedFailedFlag &&
    !audible &&
    !userPausedByUser
  emitSync({
    needsTapToPlay: needsTap,
    showOpenInBrowser:
      embedFailedFlag ||
      (isInAppBrowser() &&
        playbackFailedInAppFlag &&
        userAttemptedPlayback &&
        experienceStarted),
  })
}

function markMusicMountForInApp() {
  if (!isInAppBrowser()) return
  document
    .querySelector('[data-music-mount-wrapper]')
    ?.classList.add('yt-mount-in-app')
}

function loadSpotifyIframeAPI() {
  if (window.__spotifyIFrameAPI) {
    return Promise.resolve(window.__spotifyIFrameAPI)
  }
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      reject(new Error('Spotify IFrame API timeout'))
    }, isInAppBrowser() ? 45000 : 30000)

    const done = () => {
      window.clearTimeout(timeout)
      if (window.__spotifyIFrameAPI) {
        recordMusicDiag({ event: 'Spotify API ready', apiStatus: 'loaded' })
        resolve(window.__spotifyIFrameAPI)
      } else reject(new Error('Spotify API missing'))
    }

    window.addEventListener('spotify-iframe-api-ready', done, { once: true })

    if (!document.querySelector('script[data-spotify-iframe-api]')) {
      window.onSpotifyIframeApiReady = (IFrameAPI) => {
        window.__spotifyIFrameAPI = IFrameAPI
        window.dispatchEvent(new CustomEvent('spotify-iframe-api-ready'))
      }
      const tag = document.createElement('script')
      tag.src = 'https://open.spotify.com/embed/iframe-api/v1'
      tag.async = true
      tag.dataset.spotifyIframeApi = '1'
      tag.onerror = () => {
        window.clearTimeout(timeout)
        reject(new Error('Spotify script failed'))
      }
      document.body.appendChild(tag)
    }
  })
}

function wireControllerListeners(controller) {
  controller.addListener('ready', () => {
    playerReady = true
    log('Spotify embed ready')
    emitSync({ ready: true, loading: false, embedFailed: false })
    syncDiagnostics({ event: 'embed ready' })
  })

  controller.addListener('playback_update', (event) => {
    const { isPaused, isBuffering } = event.data
    lastIsPaused = isPaused
    lastIsBuffering = isBuffering
    const playing = !isPaused && !isBuffering
    if (playing) {
      audibleConfirmed = true
      emitSync({
        playing: true,
        audible: true,
        loading: false,
        needsTapToPlay: false,
        playbackFailedInApp: false,
        userPlayPending: false,
      })
    } else {
      emitSync({
        playing: false,
        audible: false,
        loading: isBuffering,
      })
    }
    syncDiagnostics()
    updatePlaybackHints()
  })

  controller.addListener('playback_started', () => {
    audibleConfirmed = true
    recordMusicDiag({ event: 'playback_started' })
    emitSync({ playing: true, audible: true, playbackFailedInApp: false })
  })
}

function createSpotifyController(IFrameAPI) {
  return new Promise((resolve, reject) => {
    const el = document.getElementById(MUSIC_MOUNT_ID)
    if (!el) {
      reject(new Error(`Mount #${MUSIC_MOUNT_ID} missing`))
      return
    }

    if (embedController && playerReady) {
      resolve(embedController)
      return
    }

    log('Creating Spotify controller', spotifyMusic.uri)

    try {
      IFrameAPI.createController(
        el,
        {
          width: '200',
          height: '200',
          uri: spotifyMusic.uri,
        },
        (controller) => {
          embedController = controller
          wireControllerListeners(controller)
          window.setTimeout(() => {
            if (!playerReady && embedController) {
              playerReady = true
              emitSync({ ready: true, loading: false })
            }
            resolve(controller)
          }, isAndroidInstagramInApp() ? 5000 : 3500)
        },
      )
    } catch (err) {
      reject(err)
    }
  })
}

export function ensurePlayerInitialized() {
  if (initPromise) return initPromise

  recordMusicDiag({ event: 'ensurePlayerInitialized' })

  initPromise = (async () => {
    const api = await loadSpotifyIframeAPI()
    await createSpotifyController(api)
    return embedController
  })().catch((err) => {
    initPromise = null
    logWarn('Spotify init failed', err)
    emitSync({ embedFailed: true, loading: false })
    recordMusicDiag({ event: `init failed: ${err.message}` })
    throw err
  })

  return initPromise
}

export function bootstrapYouTubeMusicEarly() {
  return bootstrapMusicEarly()
}

export function bootstrapMusicEarly() {
  if (IS_DEV && inAppLabelAtInit) log('in-app:', inAppLabelAtInit)
  emitSync({ inAppLabel: inAppLabelAtInit })
  markMusicMountForInApp()
  void ensurePlayerInitialized().catch(() => {})
  return Promise.resolve(null)
}

function requestPlay(reason) {
  if (!embedController || userPausedByUser) return
  log('play:', reason)
  recordMusicDiag({ lastPlaybackRequest: reason, event: `play: ${reason}` })
  try {
    embedController.play()
  } catch (err) {
    logWarn('play failed', err)
  }
}

function schedulePostTapVerify() {
  if (postTapTimer) window.clearTimeout(postTapTimer)
  const delays = isAndroidInstagramInApp()
    ? [3500, 7500, 11000]
    : isInAppBrowser()
      ? [2500, 5500, 8500]
      : [1800, 4000]

  let step = 0
  const check = () => {
    postTapTimer = null
    if (userPausedByUser) return
    if (!lastIsPaused && !lastIsBuffering) {
      audibleConfirmed = true
      emitSync({ playbackFailedInApp: false, userPlayPending: false })
      recordMusicDiag({ verifyOutcome: 'ok', event: 'verify ok' })
      updatePlaybackHints()
      return
    }
    if (step < delays.length - 1) {
      step += 1
      postTapTimer = window.setTimeout(
        check,
        delays[step] - delays[step - 1],
      )
      return
    }
    emitSync({
      userPlayPending: false,
      playbackFailedInApp: isInAppBrowser() && userAttemptedPlayback,
    })
    recordMusicDiag({ verifyOutcome: 'failed-final', event: 'verify failed' })
    updatePlaybackHints()
  }
  postTapTimer = window.setTimeout(check, delays[0])
}

export function playMusicFromUserGestureSync() {
  userAttemptedPlayback = true
  userPausedByUser = false
  emitSync({ userPlayPending: true, playbackFailedInApp: false })
  recordMusicDiag({ event: 'sync tap play' })

  if (!embedController || !playerReady) {
    void ensurePlayerInitialized().then(() => {
      if (isAndroidDevice()) {
        emitSync({ userPlayPending: false, needsTapToPlay: true })
        return
      }
      playMusicFromUserGestureSync()
    })
    return false
  }

  requestPlay('user-gesture-sync')
  window.setTimeout(() => {
    emitSync({ userPlayPending: false })
    syncDiagnostics()
    updatePlaybackHints()
  }, 400)
  schedulePostTapVerify()
  return true
}

export async function resumeFromUserGesture() {
  return playMusicFromUserGestureSync()
}

export function pausePlayback() {
  if (!embedController || !playerReady) return
  userPausedByUser = true
  try {
    embedController.pause()
    emitSync({ playing: false, audible: false, loading: false })
    updatePlaybackHints()
  } catch (err) {
    logWarn('pause failed', err)
  }
}

export function ensureAudibleFromUserGesture() {
  return playMusicFromUserGestureSync()
}

export function nudgeMusicFromSectionTouch() {
  if (userPausedByUser) return
  playMusicFromUserGestureSync()
}

export function startMusicWhenHomeVisible() {
  experienceStarted = true
  if (!homePipelinePromise) {
    homePipelinePromise = runHomeMusicPipeline().finally(() => {
      homePipelinePromise = null
    })
  }
  return homePipelinePromise
}

async function runHomeMusicPipeline() {
  log('home visible — Spotify autoplay attempt')
  try {
    await ensurePlayerInitialized()
  } catch {
    emitSync({ needsTapToPlay: true })
    return
  }
  if (userPausedByUser) return
  requestPlay('home-autoplay')
  window.setTimeout(() => {
    if (!lastIsPaused || lastIsBuffering) {
      if (!lastIsPaused && !lastIsBuffering) audibleConfirmed = true
    } else {
      emitSync({ needsTapToPlay: true })
    }
    updatePlaybackHints()
    syncDiagnostics()
  }, isInAppBrowser() ? 2800 : 1800)
}

export function useYouTubePlayer() {
  return useSpotifyPlayer()
}

export function useSpotifyPlayer() {
  const subscribed = useRef(true)
  const [ready, setReady] = useState(playerReady)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(!playerReady)
  const [embedFailed, setEmbedFailed] = useState(false)
  const [volume, setVolume] = useState(70)
  const [audible, setAudible] = useState(false)
  const [needsTapToPlay, setNeedsTapToPlay] = useState(false)
  const [userPlayPending, setUserPlayPending] = useState(false)
  const [inAppLabel, setInAppLabel] = useState(inAppLabelAtInit)
  const [showOpenInBrowser, setShowOpenInBrowser] = useState(false)
  const [playbackFailedInApp, setPlaybackFailedInApp] = useState(false)

  useEffect(() => {
    subscribed.current = true
    const onPatch = (patch) => {
      if (!subscribed.current) return
      if (patch.ready !== undefined) setReady(patch.ready)
      if (patch.playing !== undefined) setPlaying(patch.playing)
      if (patch.loading !== undefined) setLoading(patch.loading)
      if (patch.audible !== undefined) setAudible(patch.audible)
      if (patch.embedFailed !== undefined) setEmbedFailed(patch.embedFailed)
      if (patch.needsTapToPlay !== undefined) setNeedsTapToPlay(patch.needsTapToPlay)
      if (patch.userPlayPending !== undefined) setUserPlayPending(patch.userPlayPending)
      if (patch.inAppLabel !== undefined) setInAppLabel(patch.inAppLabel)
      if (patch.showOpenInBrowser !== undefined) {
        setShowOpenInBrowser(patch.showOpenInBrowser)
      }
      if (patch.playbackFailedInApp !== undefined) {
        setPlaybackFailedInApp(patch.playbackFailedInApp)
      }
    }
    syncSubscribers.add(onPatch)
    if (playerReady) onPatch({ ready: true, loading: false })
    ensurePlayerInitialized().catch(() => {})
    return () => {
      subscribed.current = false
      syncSubscribers.delete(onPatch)
    }
  }, [])

  const play = useCallback(() => playMusicFromUserGestureSync(), [])
  const pause = useCallback(() => pausePlayback(), [])
  const toggle = useCallback(() => {
    if (!lastIsPaused) pausePlayback()
    else playMusicFromUserGestureSync()
  }, [])
  const setVolumeState = useCallback((v) => setVolume(v), [])
  const mute = useCallback(() => {}, [])
  const unmute = useCallback(() => {}, [])

  return {
    ready,
    playing,
    loading,
    embedFailed,
    volume,
    audible,
    needsTapToPlay,
    userPlayPending,
    inAppLabel,
    showOpenInBrowser,
    playbackFailedInApp,
    play,
    pause,
    toggle,
    setVolume: setVolumeState,
    mute,
    unmute,
  }
}