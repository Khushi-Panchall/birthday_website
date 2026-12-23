import { useCallback, useEffect, useRef, useState } from 'react'
import { youtubeMusic } from '../data/birthdayData'
import {
  isAndroidDevice,
  isIOSDevice,
  isMobileBrowser,
} from '../utils/device'

export const YOUTUBE_MOUNT_ID = 'yt-birthday-player'

const LOG = '[DhruvMusic]'

let youtubeApiPromise = null
let sharedPlayer = null
let sharedReady = false
let autoplayRoutineStarted = false
let gestureUnlockAttached = false
let audibleConfirmed = false
let experienceStarted = false
let experiencePlaybackScheduled = false
let autoplayRetriesScheduled = false
let pendingAutoplayForExperience = false
let playerCreating = false
let userPausedByUser = false
let playbackInFlight = false
let autoplayRetryTimers = []
const syncSubscribers = new Set()

function isLivePlayerPlaying() {
  const YT = window.YT
  if (!sharedPlayer || !sharedReady || !YT) return false
  return isPlayingState(getPlayerStateSafe(sharedPlayer), YT)
}

function clearAutoplayRetryTimers() {
  autoplayRetryTimers.forEach((id) => window.clearTimeout(id))
  autoplayRetryTimers = []
}

export function pausePlayback() {
  if (!sharedPlayer || !sharedReady) return
  userPausedByUser = true
  playbackInFlight = false
  clearAutoplayRetryTimers()
  try {
    sharedPlayer.pauseVideo()
    console.info(`${LOG} pauseVideo (user)`)
    emitSync({ playing: false, audible: false, loading: false })
  } catch (err) {
    console.warn(`${LOG} pauseVideo failed`, err)
  }
}

/** Play / pause using the real YouTube state (not React state). */
export function getIsMusicPlaying() {
  return isLivePlayerPlaying()
}

export function toggleMusicControl() {
  if (!sharedPlayer || !sharedReady || !window.YT) return
  if (isLivePlayerPlaying()) pausePlayback()
  else resumeFromUserGesture()
}

function emitSync(patch) {
  syncSubscribers.forEach((fn) => {
    try {
      fn(patch)
    } catch {
      /* ignore */
    }
  })
}

/** Load the YouTube IFrame API as early as possible (during preloader). */
export function bootstrapYouTubeMusicEarly() {
  return loadYouTubeIframeAPI()
}

function refreshPlayerSync() {
  const YT = window.YT
  if (!sharedPlayer || !sharedReady || !YT) {
    return false
  }
  const state = getPlayerStateSafe(sharedPlayer)
  const playing = isPlayingState(state, YT)
  const audible = playing && isAudiblePlayback(sharedPlayer, YT)
  if (audible) audibleConfirmed = true
  emitSync({
    playing,
    audible,
    loading: state === YT.PlayerState.BUFFERING,
    volume: 70,
  })
  return playing
}

function loadYouTubeIframeAPI() {
  if (youtubeApiPromise) return youtubeApiPromise

  youtubeApiPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('No window'))
      return
    }

    if (window.YT?.Player) {
      console.info(`${LOG} YouTube API already loaded`)
      resolve(window.YT)
      return
    }

    const previousReady = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.()
      if (window.YT?.Player) {
        console.info(`${LOG} YouTube IFrame API loaded`)
        resolve(window.YT)
      } else reject(new Error('YouTube API failed to load'))
    }

    if (!document.getElementById('youtube-iframe-api')) {
      const tag = document.createElement('script')
      tag.id = 'youtube-iframe-api'
      tag.src = 'https://www.youtube.com/iframe_api'
      tag.onerror = () => reject(new Error('YouTube script failed'))
      document.body.appendChild(tag)
    }
  })

  return youtubeApiPromise
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function waitForSharedReady(timeoutMs = 20000) {
  const start = Date.now()
  while (!sharedReady && Date.now() - start < timeoutMs) {
    await wait(50)
  }
  return sharedReady
}

function getPlayerStateSafe(player) {
  try {
    return player.getPlayerState()
  } catch {
    return -1
  }
}

function isPlayingState(state, YT) {
  return state === YT.PlayerState.PLAYING || state === YT.PlayerState.BUFFERING
}

function isAudiblePlayback(player, YT) {
  try {
    const state = getPlayerStateSafe(player)
    if (!isPlayingState(state, YT)) return false
    return !player.isMuted() && player.getVolume() > 0
  } catch {
    return false
  }
}

function isMusicControlEvent(event) {
  const target = event?.target
  if (!target || typeof target.closest !== 'function') return false
  return Boolean(target.closest('.music-floating-controls'))
}

function configureIframe(player) {
  try {
    const iframe = player.getIframe?.()
    if (iframe) {
      iframe.setAttribute(
        'allow',
        'autoplay; encrypted-media; accelerometer; gyroscope; picture-in-picture; web-share',
      )
      iframe.setAttribute('allowfullscreen', '')
      iframe.setAttribute('playsinline', '1')
      iframe.setAttribute('webkit-playsinline', '1')
      iframe.setAttribute('referrerpolicy', 'origin')
    }
  } catch (err) {
    console.warn(`${LOG} could not set iframe allow attribute`, err)
  }
}

function requestPlayVideo(player, reason, { urgent = false } = {}) {
  if (!player) return
  if (playbackInFlight && !urgent) {
    console.info(`${LOG} playVideo skipped (in flight) — ${reason}`)
    return
  }
  playbackInFlight = true
  try {
    console.info(`${LOG} playVideo — ${reason}`)
    player.playVideo()
  } catch (err) {
    console.warn(`${LOG} playVideo failed — ${reason}`, err)
  } finally {
    const cooldown = urgent ? 120 : isAndroidDevice() ? 250 : 400
    window.setTimeout(() => {
      playbackInFlight = false
    }, cooldown)
  }
}

function startAudiblePlayback(player, reason = 'audible start', urgent = false) {
  try {
    player.unMute()
    player.setVolume(70)
    requestPlayVideo(player, reason, { urgent })
  } catch (err) {
    console.warn(`${LOG} startAudiblePlayback failed`, err)
  }
}

/** Resume or unmute from a user gesture — does not seek to start. */
export function resumeFromUserGesture() {
  const YT = window.YT
  if (!sharedPlayer || !sharedReady || !YT) {
    pendingGestureKick = true
    console.info(`${LOG} resume queued (player not ready)`)
    return false
  }

  userPausedByUser = false

  try {
    const state = getPlayerStateSafe(sharedPlayer)
    if (isPlayingState(state, YT)) {
      if (!isAudiblePlayback(sharedPlayer, YT)) {
        sharedPlayer.unMute()
        sharedPlayer.setVolume(70)
        audibleConfirmed = true
        removeGestureUnlockListeners()
        refreshPlayerSync()
        console.info(`${LOG} unmuted ongoing playback (user gesture)`)
      }
      return true
    }

    configureIframe(sharedPlayer)
    startAudiblePlayback(sharedPlayer, 'resume from gesture', true)
    window.setTimeout(() => {
      if (isAudiblePlayback(sharedPlayer, YT)) {
        audibleConfirmed = true
        removeGestureUnlockListeners()
      }
      refreshPlayerSync()
    }, 250)
    return true
  } catch (err) {
    console.error(`${LOG} resume failed`, err)
    return false
  }
}

/** @deprecated use resumeFromUserGesture — kept for bindMusicGesture */
export function kickPlaybackFromUserGesture() {
  return resumeFromUserGesture()
}

let gestureHandlerRef = null
let pendingGestureKick = false
const GESTURE_UNLOCK_EVENTS = [
  'touchstart',
  'touchend',
  'pointerdown',
  'click',
  'keydown',
]

function removeGestureUnlockListeners() {
  if (!gestureHandlerRef) return
  GESTURE_UNLOCK_EVENTS.forEach((ev) => {
    window.removeEventListener(ev, gestureHandlerRef, true)
  })
  gestureHandlerRef = null
  gestureUnlockAttached = false
}

function attachGestureUnlock(player, YT) {
  if (gestureUnlockAttached || audibleConfirmed) return
  gestureUnlockAttached = true
  console.info(`${LOG} autoplay blocked — will unmute on first site interaction`)

  const android = isAndroidDevice()

  gestureHandlerRef = (e) => {
    if (isMusicControlEvent(e)) return
    if (!sharedPlayer || !sharedReady || audibleConfirmed) {
      removeGestureUnlockListeners()
      return
    }
    if (userPausedByUser) return
    if (e?.type === 'keydown' && e.key !== ' ' && e.key !== 'Enter') return

    // Android Chrome: unmute/play must run synchronously on touchstart/touchend.
    if (android && e.type === 'click') return

    const state = getPlayerStateSafe(sharedPlayer)
    if (isPlayingState(state, YT) && !isAudiblePlayback(sharedPlayer, YT)) {
      sharedPlayer.unMute()
      sharedPlayer.setVolume(70)
      requestPlayVideo(sharedPlayer, 'gesture unmute', { urgent: true })
      audibleConfirmed = true
      removeGestureUnlockListeners()
      refreshPlayerSync()
      console.info(`${LOG} unmuted via page interaction (${e.type})`)
      return
    }

    if (!isPlayingState(state, YT)) {
      resumeFromUserGesture()
    }
  }

  GESTURE_UNLOCK_EVENTS.forEach((ev) => {
    const passive =
      ev !== 'touchstart' && ev !== 'touchend' && ev !== 'pointerdown'
    window.addEventListener(ev, gestureHandlerRef, { capture: true, passive })
  })
}

function beginExperiencePlayback() {
  const YT = window.YT
  if (!sharedPlayer || !sharedReady || !YT) {
    pendingAutoplayForExperience = true
    return
  }
  pendingAutoplayForExperience = false
  runAutoplayRoutine(sharedPlayer, YT)
}

/** Call when the home page is shown (after preloader + paint). */
export function notifyExperienceStarted() {
  if (!experiencePlaybackScheduled) {
    experiencePlaybackScheduled = true
    experienceStarted = true
    console.info(`${LOG} home visible — auto-starting music`)
  }

  const kickAutoplay = async () => {
    beginExperiencePlayback()
    if (!sharedReady) {
      const ready = await waitForSharedReady(18000)
      if (ready && !userPausedByUser) {
        console.info(`${LOG} player ready after home — starting playback`)
        beginExperiencePlayback()
      }
    }
  }

  void kickAutoplay()

  if (autoplayRetriesScheduled) return
  autoplayRetriesScheduled = true

  const retryDelays = [800, 1800, 3500, 6000]
  retryDelays.forEach((ms) => {
    const id = window.setTimeout(async () => {
      if (userPausedByUser) return
      if (!sharedPlayer || !sharedReady || !window.YT) return
      const YT = window.YT
      if (refreshPlayerSync()) return
      console.info(`${LOG} retry muted autoplay (+${ms}ms)`)
      const ok = await runMutedAutoplay(sharedPlayer, YT)
      if (!ok) refreshPlayerSync()
      else if (!audibleConfirmed) attachGestureUnlock(sharedPlayer, YT)
    }, ms)
    autoplayRetryTimers.push(id)
  })
}

async function runMutedAutoplay(player, YT) {
  if (userPausedByUser) return false
  try {
    if (!player || !YT) return false
    configureIframe(player)
    player.mute()
    player.setVolume(70)
    requestPlayVideo(player, 'muted autoplay')
    const delay = isIOSDevice() ? 1000 : isAndroidDevice() ? 1300 : 700
    await wait(delay)
    if (refreshPlayerSync()) {
      console.info(`${LOG} muted autoplay active`)
      return true
    }
    requestPlayVideo(player, 'muted autoplay retry')
    await wait(500)
    return refreshPlayerSync()
  } catch (err) {
    console.warn(`${LOG} muted autoplay failed`, err)
    return false
  }
}

async function runAutoplayRoutine(player, YT) {
  if (!player || !YT || userPausedByUser) return

  const mobile = isMobileBrowser()
  console.info(`${LOG} autoplay routine (mobile=${mobile})`)

  if (autoplayRoutineStarted) {
    if (userPausedByUser) return
    const state = getPlayerStateSafe(player)
    if (!isPlayingState(state, YT)) {
      await runMutedAutoplay(player, YT)
      if (!audibleConfirmed) attachGestureUnlock(player, YT)
    }
    return
  }

  autoplayRoutineStarted = true

  try {
    configureIframe(player)

    const android = isAndroidDevice()

    // Android: audible autoplay usually fails and can block muted start — go muted first.
    if (!android) {
      startAudiblePlayback(player, 'autoplay audible first')
      await wait(mobile ? 1100 : 900)

      if (refreshPlayerSync() && isAudiblePlayback(player, YT)) {
        audibleConfirmed = true
        console.info(`${LOG} autoplay success (audible)`)
        return
      }
      console.warn(`${LOG} audible autoplay blocked — trying muted`)
    } else {
      console.info(`${LOG} Android — starting with muted autoplay`)
    }

    const ok = await runMutedAutoplay(player, YT)
    if (!ok) {
      refreshPlayerSync()
    }
    if (!audibleConfirmed) attachGestureUnlock(player, YT)
  } catch (err) {
    console.error(`${LOG} autoplay routine error`, err)
    emitSync({ playing: false, audible: false, loading: false })
    attachGestureUnlock(player, YT)
  }
}

function handlePlayerError(code) {
  const messages = {
    2: 'Invalid parameter',
    5: 'HTML5 player error',
    100: 'Video not found',
    101: 'Embedding disabled by owner',
    150: 'Embedding restricted by owner',
  }
  console.error(
    `${LOG} YouTube onError code=${code} (${messages[code] || 'unknown'})`,
  )
  emitSync({ embedFailed: true, playing: false, audible: false, loading: false })
}

function stateLabel(data, YT) {
  if (!YT) return String(data)
  const { PlayerState } = YT
  const map = {
    [PlayerState.ENDED]: 'ENDED',
    [PlayerState.PLAYING]: 'PLAYING',
    [PlayerState.PAUSED]: 'PAUSED',
    [PlayerState.BUFFERING]: 'BUFFERING',
    [PlayerState.CUED]: 'CUED',
  }
  return map[data] ?? `state-${data}`
}

export function useYouTubePlayer() {
  const subscribed = useRef(true)

  const [ready, setReady] = useState(sharedReady)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(!sharedReady)
  const [embedFailed, setEmbedFailed] = useState(false)
  const [volume, setVolumeState] = useState(70)
  const [audible, setAudible] = useState(false)

  useEffect(() => {
    const onPatch = (patch) => {
      if (!subscribed.current) return
      if (patch.ready !== undefined) setReady(patch.ready)
      if (patch.playing !== undefined) setPlaying(patch.playing)
      if (patch.loading !== undefined) setLoading(patch.loading)
      if (patch.audible !== undefined) setAudible(patch.audible)
      if (patch.embedFailed !== undefined) setEmbedFailed(patch.embedFailed)
      if (patch.volume !== undefined) setVolumeState(patch.volume)
    }

    syncSubscribers.add(onPatch)
    if (sharedReady) {
      onPatch({ ready: true, loading: false })
      refreshPlayerSync()
    }

    return () => {
      syncSubscribers.delete(onPatch)
    }
  }, [])

  useEffect(() => {
    subscribed.current = true
    let cancelled = false

    const init = async () => {
      try {
        const YT = await loadYouTubeIframeAPI()

        if (sharedPlayer && sharedReady) {
          console.info(`${LOG} reusing existing YouTube player instance`)
          setReady(true)
          setLoading(false)
          refreshPlayerSync()
          if (experienceStarted || pendingAutoplayForExperience) {
            beginExperiencePlayback()
          }
          return
        }

        if (playerCreating && !sharedReady) {
          await waitForSharedReady()
        }

        if (sharedPlayer && sharedReady) {
          console.info(`${LOG} player became ready after wait`)
          setReady(true)
          setLoading(false)
          refreshPlayerSync()
          if (experienceStarted || pendingAutoplayForExperience) {
            beginExperiencePlayback()
          }
          return
        }

        await wait(0)

        const el = document.getElementById(YOUTUBE_MOUNT_ID)
        if (!el) {
          console.error(`${LOG} mount element #${YOUTUBE_MOUNT_ID} not found`)
          setEmbedFailed(true)
          setLoading(false)
          return
        }

        if (el.querySelector('iframe') && sharedPlayer) {
          console.info(`${LOG} iframe already present — waiting for ready`)
          await waitForSharedReady()
          if (sharedReady) {
            setReady(true)
            setLoading(false)
            refreshPlayerSync()
            return
          }
        }

        const mobileAtInit = isMobileBrowser()
        playerCreating = true

        console.info(
          `${LOG} creating player videoId=${youtubeMusic.videoId} embed=${youtubeMusic.embedUrl} mobile=${mobileAtInit}`,
        )

        sharedPlayer = new YT.Player(YOUTUBE_MOUNT_ID, {
          host: 'https://www.youtube.com',
          videoId: youtubeMusic.videoId,
          width: '200',
          height: '200',
          playerVars: {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            enablejsapi: 1,
            fs: 0,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            mute: mobileAtInit ? 1 : 0,
            origin: window.location.origin,
            iv_load_policy: 3,
          },
          events: {
            onReady: (event) => {
              playerCreating = false
              sharedPlayer = event.target
              sharedReady = true
              configureIframe(event.target)
              try {
                event.target.setVolume(70)
              } catch {
                /* ignore */
              }

              console.info(`${LOG} player ready — origin ${window.location.origin}`)

              if (pendingGestureKick) {
                pendingGestureKick = false
                resumeFromUserGesture()
              } else if (experienceStarted || pendingAutoplayForExperience) {
                beginExperiencePlayback()
              } else {
                pendingAutoplayForExperience = true
              }

              emitSync({ ready: true, loading: false })
              refreshPlayerSync()
            },
            onAutoplayBlocked: () => {
              console.warn(`${LOG} onAutoplayBlocked — trying muted`)
              runMutedAutoplay(sharedPlayer, YT).then((ok) => {
                if (!ok) refreshPlayerSync()
                if (!audibleConfirmed) attachGestureUnlock(sharedPlayer, YT)
              })
            },
            onStateChange: (event) => {
              const { data } = event
              console.info(`${LOG} onStateChange ${stateLabel(data, YT)}`)

              if (data === YT.PlayerState.PLAYING) {
                if (userPausedByUser) {
                  try {
                    event.target.pauseVideo()
                  } catch {
                    /* ignore */
                  }
                  emitSync({
                    playing: false,
                    audible: false,
                    loading: false,
                  })
                  return
                }
                const isAudible = isAudiblePlayback(event.target, YT)
                if (isAudible) audibleConfirmed = true
                emitSync({
                  playing: true,
                  loading: false,
                  audible: isAudible,
                })
              } else if (data === YT.PlayerState.BUFFERING) {
                emitSync({ playing: true, loading: true })
              } else if (
                data === YT.PlayerState.PAUSED ||
                data === YT.PlayerState.ENDED
              ) {
                if (data === YT.PlayerState.PAUSED) {
                  console.info(`${LOG} video paused`)
                }
                emitSync({ playing: false, audible: false, loading: false })
              }

              if (data === YT.PlayerState.ENDED) {
                userPausedByUser = false
                event.target.seekTo(0)
                requestPlayVideo(event.target, 'loop after end')
              }
            },
            onError: (event) => {
              handlePlayerError(event?.data)
              emitSync({
                embedFailed: true,
                playing: false,
                audible: false,
                loading: false,
              })
            },
          },
        })
      } catch (err) {
        playerCreating = false
        console.error(`${LOG} init failed`, err)
        if (!cancelled && subscribed.current) {
          setEmbedFailed(true)
          setLoading(false)
        }
      }
    }

    init()

    return () => {
      cancelled = true
      subscribed.current = false
    }
  }, [])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || !sharedPlayer || !sharedReady) {
        return
      }
      if (userPausedByUser) return
      const YT = window.YT
      if (!YT) return
      const state = getPlayerStateSafe(sharedPlayer)
      if (!isPlayingState(state, YT)) {
        try {
          if (audibleConfirmed) {
            startAudiblePlayback(sharedPlayer, 'tab visible resume')
          } else {
            sharedPlayer.mute()
            requestPlayVideo(sharedPlayer, 'tab visible muted resume')
          }
        } catch {
          /* ignore */
        }
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  const play = useCallback(() => resumeFromUserGesture(), [])

  const pause = useCallback(() => pausePlayback(), [])

  const toggle = useCallback(() => {
    const YT = window.YT
    if (!sharedPlayer || !sharedReady || !YT) return
    const state = getPlayerStateSafe(sharedPlayer)
    if (isPlayingState(state, YT)) pause()
    else play()
  }, [play, pause])

  const setVolume = useCallback((value) => {
    const v = Math.max(0, Math.min(100, Math.round(value)))
    setVolumeState(v)
    if (!sharedPlayer || !sharedReady) return
    try {
      sharedPlayer.setVolume(v)
      if (v === 0) sharedPlayer.mute()
      else sharedPlayer.unMute()
      const isAudible =
        v > 0 && isAudiblePlayback(sharedPlayer, window.YT)
      if (isAudible) audibleConfirmed = true
      setAudible(isAudible)
    } catch {
      /* ignore */
    }
  }, [])

  const mute = useCallback(() => setVolume(0), [setVolume])

  const unmute = useCallback(
    (level = 70) => setVolume(level || volume || 70),
    [setVolume, volume],
  )

  return {
    ready,
    playing,
    loading,
    embedFailed,
    volume,
    audible,
    play,
    pause,
    toggle,
    setVolume,
    mute,
    unmute,
  }
}