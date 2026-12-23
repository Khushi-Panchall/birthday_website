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
let pendingAutoplayForExperience = false
let playerCreating = false
const syncSubscribers = new Set()

function emitSync(patch) {
  syncSubscribers.forEach((fn) => {
    try {
      fn(patch)
    } catch {
      /* ignore */
    }
  })
}

function loadYouTubeIframeAPI() {
  if (youtubeApiPromise) return youtubeApiPromise

  youtubeApiPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('No window'))
      return
    }

    if (window.YT?.Player) {
      resolve(window.YT)
      return
    }

    const previousReady = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.()
      if (window.YT?.Player) resolve(window.YT)
      else reject(new Error('YouTube API failed to load'))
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

function startAudiblePlayback(player) {
  player.unMute()
  player.setVolume(70)
  player.playVideo()
}

/** Unmute if already playing; otherwise start — never seeks/restarts mid-song. */
function startOrResumeAudiblePlayback(player, YT) {
  const state = getPlayerStateSafe(player)
  if (isPlayingState(state, YT)) {
    if (isAudiblePlayback(player, YT)) return true
    player.unMute()
    player.setVolume(70)
    audibleConfirmed = true
    removeGestureUnlockListeners()
    emitSync({ playing: true, audible: true, loading: false, volume: 70 })
    console.info(`${LOG} unmuted ongoing playback (user gesture)`)
    return true
  }
  configureIframe(player)
  startAudiblePlayback(player)
  return true
}

/** Call synchronously inside touch/click handlers (required on Android Chrome). */
export function kickPlaybackFromUserGesture() {
  const YT = window.YT
  if (!sharedPlayer || !sharedReady || !YT) {
    pendingGestureKick = true
    console.info(`${LOG} gesture kick queued (player not ready yet)`)
    return false
  }

  try {
    startOrResumeAudiblePlayback(sharedPlayer, YT)
    window.setTimeout(() => {
      if (isAudiblePlayback(sharedPlayer, YT)) {
        audibleConfirmed = true
        removeGestureUnlockListeners()
        emitSync({ playing: true, audible: true, loading: false, volume: 70 })
      }
    }, 200)
    return true
  } catch (err) {
    console.error(`${LOG} gesture kick failed`, err)
    return false
  }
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

  gestureHandlerRef = (e) => {
    if (!sharedPlayer || !sharedReady || audibleConfirmed) {
      removeGestureUnlockListeners()
      return
    }
    if (e?.type === 'keydown' && e.key !== ' ' && e.key !== 'Enter') return

    kickPlaybackFromUserGesture()
  }

  GESTURE_UNLOCK_EVENTS.forEach((ev) => {
    const passive = ev !== 'touchstart' && ev !== 'touchend'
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
  beginExperiencePlayback()
  window.setTimeout(() => {
    if (!sharedPlayer || !sharedReady || !window.YT) return
    const YT = window.YT
    const state = getPlayerStateSafe(sharedPlayer)
    if (!isPlayingState(state, YT)) {
      console.info(`${LOG} retry muted autoplay after home visible`)
      runMutedAutoplay(sharedPlayer, YT).then((ok) => {
        if (ok && !audibleConfirmed) attachGestureUnlock(sharedPlayer, YT)
      })
    }
  }, 1200)
}

async function runMutedAutoplay(player, YT) {
  try {
    if (!player || !YT) return false
    configureIframe(player)
    player.mute()
    player.setVolume(70)
    player.playVideo()
    const delay = isIOSDevice() ? 1000 : isAndroidDevice() ? 850 : 700
    await wait(delay)
    if (isPlayingState(getPlayerStateSafe(player), YT)) {
      console.info(`${LOG} muted autoplay active`)
      emitSync({ playing: true, audible: false, loading: false, volume: 70 })
      return true
    }
    player.playVideo()
    await wait(500)
    const playing = isPlayingState(getPlayerStateSafe(player), YT)
    if (playing) {
      emitSync({ playing: true, audible: false, loading: false, volume: 70 })
    }
    return playing
  } catch (err) {
    console.warn(`${LOG} muted autoplay failed`, err)
    return false
  }
}

async function runAutoplayRoutine(player, YT) {
  if (!player || !YT) return

  const mobile = isMobileBrowser()
  console.info(`${LOG} autoplay routine (mobile=${mobile})`)

  if (autoplayRoutineStarted) {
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

    if (mobile) {
      const ok = await runMutedAutoplay(player, YT)
      if (!ok) {
        console.warn(`${LOG} mobile muted autoplay did not start`)
        emitSync({ playing: false, audible: false, loading: false })
      }
      attachGestureUnlock(player, YT)
      return
    }

    startAudiblePlayback(player)
    await wait(900)
    if (isAudiblePlayback(player, YT)) {
      audibleConfirmed = true
      console.info(`${LOG} desktop autoplay success (audible)`)
      emitSync({ playing: true, audible: true, loading: false, volume: 70 })
      return
    }

    const ok = await runMutedAutoplay(player, YT)
    if (!ok) {
      emitSync({ playing: false, audible: false, loading: false })
    }
    attachGestureUnlock(player, YT)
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
    `${LOG} YouTube onError code=${code} (${messages[code] || 'unknown'}) — check embed permissions for Shorts`,
  )
  emitSync({ embedFailed: true, playing: false, audible: false, loading: false })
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
          const state = getPlayerStateSafe(sharedPlayer)
          setPlaying(isPlayingState(state, YT))
          setAudible(isAudiblePlayback(sharedPlayer, YT))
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
          const state = getPlayerStateSafe(sharedPlayer)
          setPlaying(isPlayingState(state, YT))
          setAudible(isAudiblePlayback(sharedPlayer, YT))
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

        const mobileAtInit = isMobileBrowser()
        playerCreating = true

        console.info(
          `${LOG} creating YouTube player for video ${youtubeMusic.videoId} (mobile=${mobileAtInit})`,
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

              console.info(`${LOG} onReady — origin ${window.location.origin}`)

              if (pendingGestureKick) {
                pendingGestureKick = false
                kickPlaybackFromUserGesture()
              } else if (experienceStarted || pendingAutoplayForExperience) {
                beginExperiencePlayback()
              } else {
                pendingAutoplayForExperience = true
              }

              emitSync({ ready: true, loading: false })
            },
            onAutoplayBlocked: () => {
              console.warn(`${LOG} onAutoplayBlocked from YouTube`)
              if (!audibleConfirmed) {
                attachGestureUnlock(sharedPlayer, YT)
              }
            },
            onStateChange: (event) => {
              const { data } = event

              if (data === YT.PlayerState.PLAYING) {
                const isAudible = isAudiblePlayback(event.target, YT)
                if (isAudible) audibleConfirmed = true
                emitSync({
                  playing: true,
                  loading: false,
                  audible: isAudible,
                })
              } else if (
                data === YT.PlayerState.PAUSED ||
                data === YT.PlayerState.ENDED
              ) {
                emitSync({ playing: false, audible: false })
              } else if (data === YT.PlayerState.BUFFERING) {
                emitSync({ loading: true })
              }

              if (data === YT.PlayerState.ENDED) {
                event.target.seekTo(0)
                event.target.playVideo()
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
      const YT = window.YT
      if (!YT) return
      const state = getPlayerStateSafe(sharedPlayer)
      if (!isPlayingState(state, YT)) {
        try {
          if (audibleConfirmed) startAudiblePlayback(sharedPlayer)
          else {
            sharedPlayer.mute()
            sharedPlayer.playVideo()
          }
        } catch {
          /* ignore */
        }
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  const play = useCallback(() => kickPlaybackFromUserGesture(), [])

  const pause = useCallback(() => {
    if (!sharedPlayer || !sharedReady) return
    try {
      sharedPlayer.pauseVideo()
    } catch {
      /* ignore */
    }
  }, [])

  const toggle = useCallback(() => {
    if (playing) pause()
    else play()
  }, [playing, play, pause])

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