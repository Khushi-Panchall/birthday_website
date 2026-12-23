import { useCallback, useEffect, useRef, useState } from 'react'
import { youtubeMusic } from '../data/birthdayData'
import {
  isAndroidDevice,
  isIOSDevice,
  isMobileBrowser,
} from '../utils/device'
import { recordMusicDiag } from '../music/musicDiagnostics'
import {
  getInAppBrowserLabel,
  isAndroidInstagramInApp,
  isInAppBrowser,
  prefersPostMessageYouTubeEmbed,
} from '../utils/inAppBrowser'
import {
  createPostMessageYouTubePlayer,
  PM_PLAYER_STATE,
} from './youtubePostMessagePlayer'

export const YOUTUBE_MOUNT_ID = 'yt-birthday-player'

const LOG = '[DhruvMusic]'
const IS_DEV = import.meta.env.DEV

let youtubeApiPromise = null
let playerInitPromise = null
let sharedPlayer = null
let sharedReady = false
let autoplayRoutineStarted = false
let autoplayAttemptFinished = false
let gestureUnlockAttached = false
let audibleConfirmed = false
let experienceStarted = false
let experiencePlaybackScheduled = false
let autoplayRetriesScheduled = false
let pendingAutoplayForExperience = false
let playerCreating = false
let userPausedByUser = false
let playbackInFlight = false
let controlActionLock = false
let autoplayRetryTimers = []
let homeMusicPipelinePromise = null
let postTapVerifyTimer = null
let playerMode = 'api'
let userAttemptedPlayback = false
let postMessageResumeSeconds = 0
let diagTapCount = 0
const syncSubscribers = new Set()
const inAppLabelAtInit =
  typeof navigator !== 'undefined' ? getInAppBrowserLabel() : null

function log(...args) {
  if (IS_DEV) console.info(LOG, ...args)
}

function logWarn(...args) {
  if (IS_DEV) console.warn(LOG, ...args)
}

function logError(...args) {
  if (IS_DEV) console.error(LOG, ...args)
}

function updatePlaybackHints() {
  if (userPausedByUser) {
    emitSync({ needsTapToPlay: false })
    return
  }
  const YT = getYTNamespace()
  const live = isLivePlayerPlaying()
  const audible =
    live && sharedPlayer && sharedReady && YT
      ? isAudiblePlayback(sharedPlayer, YT)
      : false
  const needsTap =
    experienceStarted &&
    !embedFailedSync() &&
    !audible &&
    !userPausedByUser &&
    (!live || !audible)
  emitSync({
    needsTapToPlay: needsTap,
    showOpenInBrowser:
      embedFailedSync() ||
      (isInAppBrowser() &&
        playbackFailedInAppSync() &&
        userAttemptedPlayback &&
        experienceStarted),
  })
}

function getYTNamespace() {
  if (playerMode === 'postmessage') {
    return { PlayerState: PM_PLAYER_STATE }
  }
  return typeof window !== 'undefined' ? window.YT : null
}

function isPlaybackLikelyActive(YT) {
  if (!sharedPlayer || !sharedReady || !YT) return false
  const state = getPlayerStateSafe(sharedPlayer)
  if (isAudiblePlayback(sharedPlayer, YT)) return true
  if (isPlayingState(state, YT)) return true
  return state === YT.PlayerState.BUFFERING
}

function syncDiagnostics(extra = {}) {
  const YT = getYTNamespace()
  const state =
    sharedPlayer && sharedReady && YT ? getPlayerStateSafe(sharedPlayer) : null
  recordMusicDiag({
    playerMode,
    playerReady: sharedReady,
    audioSource: 'youtube-embed',
    apiStatus:
      playerMode === 'postmessage'
        ? 'skipped-iframe-api'
        : window.YT?.Player
          ? 'loaded'
          : 'not-loaded',
    playerState: state != null && YT ? stateLabel(state, YT) : 'unknown',
    muted:
      sharedPlayer && typeof sharedPlayer.isMuted === 'function'
        ? String(sharedPlayer.isMuted())
        : 'unknown',
    audible:
      sharedPlayer && YT ? isAudiblePlayback(sharedPlayer, YT) : false,
    embedFailed: embedFailedSync(),
    playbackFailedInApp: playbackFailedInAppSync(),
    ...extra,
  })
}

let embedFailedFlag = false
let playbackFailedInAppFlag = false

function embedFailedSync() {
  return embedFailedFlag
}

function playbackFailedInAppSync() {
  return playbackFailedInAppFlag
}

function emitSync(patch) {
  if (patch.embedFailed === true) embedFailedFlag = true
  if (patch.embedFailed === false) embedFailedFlag = false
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

function isLivePlayerPlaying() {
  const YT = getYTNamespace()
  if (!sharedPlayer || !sharedReady || !YT) return false
  return isPlayingState(getPlayerStateSafe(sharedPlayer), YT)
}

function clearAutoplayRetryTimers() {
  autoplayRetryTimers.forEach((id) => window.clearTimeout(id))
  autoplayRetryTimers = []
}

function iframeHasExpectedVideo(el) {
  const src = el?.querySelector('iframe')?.src ?? ''
  return src.includes(youtubeMusic.videoId)
}

function resetSingletonPlayerState() {
  sharedPlayer = null
  sharedReady = false
  playerInitPromise = null
  playerCreating = false
  autoplayRoutineStarted = false
  autoplayAttemptFinished = false
  autoplayRetriesScheduled = false
  clearAutoplayRetryTimers()
}

export function pausePlayback() {
  if (!sharedPlayer || !sharedReady) return
  userPausedByUser = true
  log('user pressed Pause')
  playbackInFlight = false
  clearAutoplayRetryTimers()
  try {
    if (playerMode === 'postmessage') {
      sharedPlayer.requestCurrentTime?.()
      postMessageResumeSeconds =
        sharedPlayer.getPlaybackSeconds?.() ?? postMessageResumeSeconds
    }
    sharedPlayer.pauseVideo()
    log('pauseVideo (user)')
    emitSync({ playing: false, audible: false, loading: false })
    updatePlaybackHints()
  } catch (err) {
    logWarn('pauseVideo failed', err)
  }
}

export function getIsMusicPlaying() {
  return isLivePlayerPlaying()
}

export function toggleMusicControl() {
  if (controlActionLock) return
  controlActionLock = true
  window.setTimeout(() => {
    controlActionLock = false
  }, 350)

  if (!sharedPlayer || !sharedReady || !getYTNamespace()) return
  const YT = getYTNamespace()
  const live = isLivePlayerPlaying()
  const audible = live && isAudiblePlayback(sharedPlayer, YT)
  if (audible) pausePlayback()
  else resumeFromUserGesture()
}

/** Section buttons: unmute or resume only when autoplay was waiting — never override user pause. */
export function nudgeMusicFromSectionTouch() {
  if (userPausedByUser || !sharedReady || !sharedPlayer || !getYTNamespace()) return
  if (prefersPostMessageYouTubeEmbed()) {
    playMusicFromUserGestureSync()
    return
  }
  const YT = getYTNamespace()
  const state = getPlayerStateSafe(sharedPlayer)
  if (isPlayingState(state, YT)) {
    if (!isAudiblePlayback(sharedPlayer, YT) && !audibleConfirmed) {
      resumeFromUserGesture()
    }
    return
  }
  if (experienceStarted && !autoplayAttemptFinished) {
    resumeFromUserGesture()
  }
}

function markYouTubeMountForInApp() {
  if (!prefersPostMessageYouTubeEmbed()) return
  document
    .querySelector('[data-music-mount-wrapper]')
    ?.classList.add('yt-mount-in-app')
}

export function bootstrapYouTubeMusicEarly() {
  if (IS_DEV && inAppLabelAtInit) {
    log('in-app browser:', inAppLabelAtInit)
  }
  emitSync({ inAppLabel: inAppLabelAtInit })
  markYouTubeMountForInApp()
  if (prefersPostMessageYouTubeEmbed()) {
    log('skipping iframe_api script — will use embed postMessage')
    void ensurePlayerInitialized().catch(() => {})
    return Promise.resolve(null)
  }
  return loadYouTubeIframeAPI()
}

/**
 * Synchronous play for Instagram/WebView — must run inside touch/pointer handler (no await).
 */
export function playMusicFromUserGestureSync() {
  userAttemptedPlayback = true
  userPausedByUser = false
  emitSync({ userPlayPending: true, playbackFailedInApp: false })
  diagTapCount += 1
  recordMusicDiag({
    tapCount: diagTapCount,
    lastTapAt: new Date().toISOString(),
    event: 'user tap play (sync)',
  })

  if (prefersPostMessageYouTubeEmbed() && (!sharedReady || !sharedPlayer)) {
    pendingGestureKick = true
    recordMusicDiag({
      event: 'tap before player ready',
      lastPlaybackRequest: 'waiting-init',
    })
    void ensurePlayerInitialized().then(() => {
      syncDiagnostics()
      if (!pendingGestureKick) return
      pendingGestureKick = false
      if (isAndroidDevice()) {
        emitSync({ userPlayPending: false, needsTapToPlay: true })
        recordMusicDiag({
          event: 'android: tap again — ready now',
          lastPlaybackRequest: 'needs-second-tap',
        })
        return
      }
      playMusicFromUserGestureSync()
    })
    return false
  }

  if (!sharedPlayer || !sharedReady || !getYTNamespace()) {
    pendingGestureKick = true
    return false
  }

  const YT = getYTNamespace()
  const resumeAt =
    postMessageResumeSeconds || sharedPlayer.getPlaybackSeconds?.() || 0

  log('sync play from user gesture', { mode: playerMode, resumeAt })
  recordMusicDiag({
    lastPlaybackRequest: `sync-play@${resumeAt}s`,
    event: `playback request mode=${playerMode}`,
  })

  if (playerMode === 'postmessage') {
    const state = getPlayerStateSafe(sharedPlayer)
    if (isPlayingState(state, YT) && isAudiblePlayback(sharedPlayer, YT)) {
      emitSync({ userPlayPending: false })
      return true
    }
    if (
      isPlayingState(state, YT) &&
      !isAudiblePlayback(sharedPlayer, YT)
    ) {
      sharedPlayer.unMute()
      sharedPlayer.setVolume(70)
      sharedPlayer.playVideo()
    } else {
      sharedPlayer.playAudibleFromGesture(resumeAt)
    }
    window.setTimeout(() => {
      if (isAudiblePlayback(sharedPlayer, YT) || isLivePlayerPlaying()) {
        if (isAudiblePlayback(sharedPlayer, YT)) audibleConfirmed = true
        removeGestureUnlockListeners()
        emitSync({ userPlayPending: false, playbackFailedInApp: false })
      }
      refreshPlayerSync()
      updatePlaybackHints()
    }, 700)
    schedulePostTapPlaybackVerify()
    return true
  }

  void resumeFromUserGesture()
  return true
}

function refreshPlayerSync() {
  const YT = getYTNamespace()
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
  if (experienceStarted) {
    window.setTimeout(() => updatePlaybackHints(), 0)
  }
  syncDiagnostics()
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
      log('YouTube API already present')
      resolve(window.YT)
      return
    }

    const apiTimeout = isInAppBrowser() ? 45000 : 30000
    const timer = window.setTimeout(() => {
      reject(new Error('YouTube API load timeout'))
    }, apiTimeout)

    const finish = (YT) => {
      window.clearTimeout(timer)
      log('YouTube API loaded')
      resolve(YT)
    }

    const fail = (err) => {
      window.clearTimeout(timer)
      reject(err)
    }

    const previousReady = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.()
      if (window.YT?.Player) finish(window.YT)
      else fail(new Error('YouTube API failed to load'))
    }

    if (!document.getElementById('youtube-iframe-api')) {
      const tag = document.createElement('script')
      tag.id = 'youtube-iframe-api'
      tag.src = 'https://www.youtube.com/iframe_api'
      tag.onerror = () => fail(new Error('YouTube script failed'))
      document.body.appendChild(tag)
    }
  })

  youtubeApiPromise.catch(() => {
    youtubeApiPromise = null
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
      iframe.setAttribute('referrerpolicy', 'origin-when-cross-origin')
    }
  } catch (err) {
    logWarn('iframe allow attribute', err)
  }
}

function requestPlayVideo(player, reason, { urgent = false } = {}) {
  if (!player) return
  if (userPausedByUser && !urgent) return
  if (playbackInFlight && !urgent) {
    log('playVideo skipped (in flight):', reason)
    return
  }
  playbackInFlight = true
  try {
    log('playVideo:', reason)
    player.playVideo()
  } catch (err) {
    logWarn('playVideo failed:', reason, err)
  } finally {
    const cooldown = urgent ? 120 : isAndroidDevice() ? 250 : 400
    window.setTimeout(() => {
      playbackInFlight = false
    }, cooldown)
  }
}

function startAudiblePlayback(player, reason = 'audible start', urgent = false) {
  if (userPausedByUser && !urgent) return
  try {
    player.setVolume(70)
    player.unMute()
    requestPlayVideo(player, reason, { urgent })
  } catch (err) {
    logWarn('startAudiblePlayback failed', err)
  }
}

/** Try to switch from muted autoplay to audible without a user gesture (works on many desktops). */
async function tryPromoteToAudible(player, YT, reason) {
  if (!player || !YT || userPausedByUser || audibleConfirmed) return false
  if (!isPlayingState(getPlayerStateSafe(player), YT)) return false

  try {
    player.unMute()
    player.setVolume(70)
    requestPlayVideo(player, `promote audible ${reason}`, { urgent: true })
    await wait(isMobileBrowser() ? 400 : 200)
    if (isAudiblePlayback(player, YT)) {
      audibleConfirmed = true
      removeGestureUnlockListeners()
      refreshPlayerSync()
      log('audible promote success', reason)
      return true
    }
  } catch (err) {
    logWarn('audible promote failed', reason, err)
  }
  refreshPlayerSync()
  return false
}

function schedulePostTapPlaybackVerify() {
  if (postTapVerifyTimer) window.clearTimeout(postTapVerifyTimer)
  const checkpoints = isAndroidInstagramInApp()
    ? [3500, 7000, 10500]
    : isInAppBrowser()
      ? [2200, 5000, 8000]
      : [1800, 4000]

  let step = 0
  const runCheck = () => {
    postTapVerifyTimer = null
    const YT = getYTNamespace()
    if (!sharedPlayer || !sharedReady || !YT || userPausedByUser) return

    if (isPlaybackLikelyActive(YT)) {
      if (isAudiblePlayback(sharedPlayer, YT)) audibleConfirmed = true
      emitSync({ playbackFailedInApp: false, userPlayPending: false })
      recordMusicDiag({
        verifyOutcome: `ok@${checkpoints[step]}ms`,
        event: 'verify: playback active',
      })
      syncDiagnostics()
      updatePlaybackHints()
      return
    }

    if (step < checkpoints.length - 1) {
      step += 1
      recordMusicDiag({
        verifyOutcome: `waiting@${checkpoints[step - 1]}ms`,
        event: `verify: still loading (${step}/${checkpoints.length})`,
      })
      postTapVerifyTimer = window.setTimeout(
        runCheck,
        checkpoints[step] - checkpoints[step - 1],
      )
      return
    }

    logWarn('playback did not start after user tap (final verify)')
    recordMusicDiag({
      verifyOutcome: 'failed-final',
      event: 'verify: marked in-app failure',
    })
    emitSync({
      userPlayPending: false,
      playbackFailedInApp: isInAppBrowser() && userAttemptedPlayback,
    })
    syncDiagnostics()
    updatePlaybackHints()
  }

  recordMusicDiag({
    verifyOutcome: 'scheduled',
    event: `verify: checkpoints ${checkpoints.join(',')}ms`,
  })
  postTapVerifyTimer = window.setTimeout(runCheck, checkpoints[0])
}

export async function resumeFromUserGesture() {
  userAttemptedPlayback = true
  emitSync({ userPlayPending: true, playbackFailedInApp: false })
  userPausedByUser = false

  if (!sharedPlayer || !sharedReady || !getYTNamespace()) {
    pendingGestureKick = true
    log('resume queued (player not ready)')
    try {
      await ensurePlayerInitialized()
    } catch (err) {
      logError('resume init failed', err)
      emitSync({
        userPlayPending: false,
        playbackFailedInApp: userAttemptedPlayback && isInAppBrowser(),
      })
      updatePlaybackHints()
      return false
    }
  }

  const YT = getYTNamespace()
  if (!sharedPlayer || !sharedReady || !YT) {
    emitSync({ userPlayPending: false })
    return false
  }

  log('user pressed Play / resume', { mode: playerMode })

  try {
    if (playerMode === 'postmessage') {
      const state = getPlayerStateSafe(sharedPlayer)
      if (
        isPlayingState(state, YT) &&
        isAudiblePlayback(sharedPlayer, YT)
      ) {
        emitSync({ userPlayPending: false })
        updatePlaybackHints()
        return true
      }
      const resumeAt =
        postMessageResumeSeconds || sharedPlayer.getPlaybackSeconds?.() || 0
      log('Instagram/postMessage play from gesture at', resumeAt)
      sharedPlayer.playFromUserGesture(resumeAt)
      window.setTimeout(() => {
        if (
          !userPausedByUser &&
          !isAudiblePlayback(sharedPlayer, YT) &&
          !isLivePlayerPlaying()
        ) {
          sharedPlayer.playAudibleFromGesture(resumeAt)
        } else if (
          isLivePlayerPlaying() &&
          !isAudiblePlayback(sharedPlayer, YT)
        ) {
          sharedPlayer.unMute()
          sharedPlayer.setVolume(70)
          sharedPlayer.playVideo()
        }
        if (isAudiblePlayback(sharedPlayer, YT)) {
          audibleConfirmed = true
          removeGestureUnlockListeners()
        }
        refreshPlayerSync()
        updatePlaybackHints()
        emitSync({ userPlayPending: false })
      }, 550)
      schedulePostTapPlaybackVerify()
      return true
    }

    await prepareMobileVideo(sharedPlayer, YT)
    const state = getPlayerStateSafe(sharedPlayer)
    if (isPlayingState(state, YT)) {
      if (!isAudiblePlayback(sharedPlayer, YT)) {
        sharedPlayer.unMute()
        sharedPlayer.setVolume(70)
        audibleConfirmed = true
        removeGestureUnlockListeners()
        refreshPlayerSync()
        log('unmuted ongoing playback')
      }
      emitSync({ userPlayPending: false })
      updatePlaybackHints()
      return true
    }

    configureIframe(sharedPlayer)
    startAudiblePlayback(sharedPlayer, 'resume from gesture', true)
    window.setTimeout(() => {
      if (isAudiblePlayback(sharedPlayer, YT)) {
        audibleConfirmed = true
        removeGestureUnlockListeners()
        emitSync({ playbackFailedInApp: false })
      }
      refreshPlayerSync()
      updatePlaybackHints()
    }, 300)
    schedulePostTapPlaybackVerify()
    return true
  } catch (err) {
    logError('resume failed', err)
    emitSync({ userPlayPending: false, playbackFailedInApp: isInAppBrowser() })
    updatePlaybackHints()
    return false
  }
}

export function kickPlaybackFromUserGesture() {
  return nudgeMusicFromSectionTouch()
}

let gestureHandlerRef = null
let pendingGestureKick = false
const GESTURE_UNLOCK_EVENTS = [
  'touchstart',
  'touchend',
  'pointerdown',
  'click',
  'keydown',
  'wheel',
  'scroll',
]

/** Call from Celebrate / any primary button — real user gesture to enable sound. */
export function ensureAudibleFromUserGesture() {
  return resumeFromUserGesture()
}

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
  log('gesture unlock armed (first interaction enables sound)')

  const android = isAndroidDevice()

  gestureHandlerRef = (e) => {
    if (isMusicControlEvent(e)) return
    if (!sharedPlayer || !sharedReady || audibleConfirmed) {
      removeGestureUnlockListeners()
      return
    }
    if (userPausedByUser) return
    if (e?.type === 'keydown' && e.key !== ' ' && e.key !== 'Enter') return
    if (android && e.type === 'click') return

    const state = getPlayerStateSafe(sharedPlayer)
    if (isPlayingState(state, YT) && !isAudiblePlayback(sharedPlayer, YT)) {
      sharedPlayer.unMute()
      sharedPlayer.setVolume(70)
      requestPlayVideo(sharedPlayer, 'gesture unmute', { urgent: true })
      audibleConfirmed = true
      removeGestureUnlockListeners()
      refreshPlayerSync()
      log('unmuted via page interaction', e.type)
      return
    }

    if (!isPlayingState(state, YT) && experienceStarted) {
      resumeFromUserGesture()
    }
  }

  GESTURE_UNLOCK_EVENTS.forEach((ev) => {
    const passive = ev !== 'keydown'
    const target = ev === 'scroll' ? window : window
    target.addEventListener(ev, gestureHandlerRef, { capture: true, passive })
  })
}

function beginExperiencePlayback() {
  const YT = getYTNamespace()
  if (!sharedPlayer || !sharedReady || !YT) {
    pendingAutoplayForExperience = true
    return
  }
  pendingAutoplayForExperience = false
  if (userPausedByUser) return
  if (isLivePlayerPlaying()) {
    refreshPlayerSync()
    return
  }
  runAutoplayRoutine(sharedPlayer, YT)
}

export function notifyExperienceStarted() {
  void startMusicWhenHomeVisible()
}

async function prepareMobileVideo(player, YT) {
  if (!player || !YT || !isMobileBrowser() || playerMode === 'postmessage') return
  try {
    configureIframe(player)
    const state = getPlayerStateSafe(player)
    const needsLoad =
      state === -1 ||
      state === YT.PlayerState.UNSTARTED ||
      state === YT.PlayerState.CUED ||
      state === YT.PlayerState.ENDED
    if (needsLoad) {
      log('mobile loadVideoById', youtubeMusic.videoId)
      player.loadVideoById({
        videoId: youtubeMusic.videoId,
        startSeconds: 0,
      })
      await wait(isAndroidDevice() ? 550 : 400)
    }
  } catch (err) {
    logWarn('prepareMobileVideo', err)
  }
}

async function runMutedAutoplay(player, YT) {
  if (userPausedByUser) return false
  try {
    if (!player || !YT) return false
    await prepareMobileVideo(player, YT)
    configureIframe(player)
    player.mute()
    player.setVolume(70)
    requestPlayVideo(player, 'muted autoplay')
    const delay = isIOSDevice() ? 1100 : isAndroidDevice() ? 1600 : 700
    await wait(delay)
    if (refreshPlayerSync()) {
      log('muted autoplay active')
      return true
    }
    requestPlayVideo(player, 'muted autoplay retry', { urgent: true })
    await wait(isAndroidDevice() ? 700 : 500)
    if (refreshPlayerSync()) return true
    if (isAndroidDevice()) {
      requestPlayVideo(player, 'android muted retry 2', { urgent: true })
      await wait(800)
    }
    return refreshPlayerSync()
  } catch (err) {
    logWarn('muted autoplay failed', err)
    return false
  }
}

async function runAutoplayRoutine(player, YT) {
  if (!player || !YT || userPausedByUser) return

  const mobile = isMobileBrowser()
  log('autoplay routine', { mobile })

  if (autoplayRoutineStarted) {
    if (userPausedByUser) return
    if (isLivePlayerPlaying()) return
    await runMutedAutoplay(player, YT)
    if (!audibleConfirmed) attachGestureUnlock(player, YT)
    return
  }

  autoplayRoutineStarted = true

  try {
    configureIframe(player)

    if (!mobile) {
      startAudiblePlayback(player, 'autoplay audible first')
      await wait(900)
      if (refreshPlayerSync() && isAudiblePlayback(player, YT)) {
        audibleConfirmed = true
        autoplayAttemptFinished = true
        log('audible autoplay success')
        return
      }
      logWarn('audible autoplay blocked — muted fallback')
    } else {
      log('mobile — muted autoplay first')
    }

    const ok = await runMutedAutoplay(player, YT)
    autoplayAttemptFinished = ok || autoplayAttemptFinished
    if (!ok) refreshPlayerSync()
    if (!audibleConfirmed) attachGestureUnlock(player, YT)
  } catch (err) {
    logError('autoplay routine error', err)
    emitSync({ playing: false, audible: false, loading: false })
    attachGestureUnlock(player, YT)
  }
}

function youtubeErrorCategory(code) {
  if (code === 101 || code === 150) return 'embedding-disabled'
  if (code === 100) return 'video-unavailable'
  if (code === 2 || code === 5 || code === 153) return 'embed-config'
  return 'player-error'
}

function handlePlayerError(code) {
  const messages = {
    2: 'Invalid parameter',
    5: 'HTML5 player error',
    100: 'Video not found',
    101: 'Embedding disabled by owner',
    150: 'Embedding restricted by owner',
    153: 'Embed blocked (referrer / client identification)',
  }
  const category = youtubeErrorCategory(code)
  logError('player error code', code, messages[code] || 'unknown', `[${category}]`)
  recordMusicDiag({
    youtubeErrorCode: String(code),
    event: `youtube error ${code} (${category})`,
  })
  syncDiagnostics()
  emitSync({
    embedFailed: true,
    playing: false,
    audible: false,
    loading: false,
    needsTapToPlay: false,
    playbackFailedInApp: isInAppBrowser() && userAttemptedPlayback,
  })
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

function handleSharedPlayerState(data, player, YT) {
  if (data === YT.PlayerState.PLAYING) {
    if (userPausedByUser) {
      try {
        player.pauseVideo()
      } catch {
        /* ignore */
      }
      emitSync({ playing: false, audible: false, loading: false })
      return
    }
    const isAudible = isAudiblePlayback(player, YT)
    if (isAudible) {
      audibleConfirmed = true
      emitSync({
        userPlayPending: false,
        playbackFailedInApp: false,
        needsTapToPlay: false,
      })
      log('playback started (audible)')
    } else {
      log('playback started (muted — awaiting user gesture for sound)')
      if (
        experienceStarted &&
        !userPausedByUser &&
        !isMobileBrowser() &&
        playerMode === 'api'
      ) {
        void tryPromoteToAudible(player, YT, 'onStatePlaying')
      }
    }
    emitSync({
      playing: true,
      loading: false,
      audible: isAudible,
    })
  } else if (data === YT.PlayerState.BUFFERING) {
    emitSync({
      playing: true,
      loading: true,
      audible: isAudiblePlayback(player, YT),
    })
  } else if (data === YT.PlayerState.PAUSED || data === YT.PlayerState.ENDED) {
    emitSync({ playing: false, audible: false, loading: false })
  }

  if (data === YT.PlayerState.ENDED && !userPausedByUser) {
    player.seekTo(0)
    requestPlayVideo(player, 'loop')
  }
}

function createPostMessagePlayerOnce() {
  return new Promise((resolve, reject) => {
    const el = document.getElementById(YOUTUBE_MOUNT_ID)
    if (!el) {
      reject(new Error(`Mount #${YOUTUBE_MOUNT_ID} missing`))
      return
    }

    if (sharedPlayer && sharedReady && playerMode === 'postmessage') {
      resolve(sharedPlayer)
      return
    }

    playerCreating = true
    log('postMessage embed player — loading', youtubeMusic.videoId)

    let settled = false
    const finishReady = (player) => {
      if (settled) return
      settled = true
      playerCreating = false
      sharedPlayer = player
      sharedReady = true
      emitSync({
        ready: true,
        loading: false,
        embedFailed: false,
        playbackFailedInApp: false,
      })
      log('postMessage player ready', window.location.origin)

      if (pendingGestureKick) {
        pendingGestureKick = false
        void resumeFromUserGesture()
      } else if (experienceStarted) {
        void startMusicWhenHomeVisible()
      } else {
        pendingAutoplayForExperience = true
      }

      refreshPlayerSync()
      resolve(player)
    }

    try {
      const YT = getYTNamespace()
      const player = createPostMessageYouTubePlayer(el, {
        onReady: () => finishReady(player),
        onStateChange: (data) => {
          log('state', stateLabel(data, YT))
          handleSharedPlayerState(data, player, YT)
        },
        onError: (code) => handlePlayerError(code),
      })
      sharedPlayer = player
      window.setTimeout(() => {
        if (!settled && sharedPlayer) finishReady(sharedPlayer)
      }, isAndroidInstagramInApp() ? 4800 : 3500)
    } catch (err) {
      playerCreating = false
      reject(err)
    }
  })
}

function createPlayerOnce(YT) {
  return new Promise((resolve, reject) => {
    const el = document.getElementById(YOUTUBE_MOUNT_ID)
    if (!el) {
      reject(new Error(`Mount #${YOUTUBE_MOUNT_ID} missing`))
      return
    }

    if (el.querySelector('iframe') && !iframeHasExpectedVideo(el)) {
      logWarn('iframe video mismatch — recreating player for', youtubeMusic.videoId)
      el.innerHTML = ''
      resetSingletonPlayerState()
    }

    if (sharedPlayer && sharedReady && iframeHasExpectedVideo(el)) {
      resolve(sharedPlayer)
      return
    }

    if (el.querySelector('iframe') && sharedReady && sharedPlayer) {
      resolve(sharedPlayer)
      return
    }

    const mobileAtInit = isMobileBrowser()
    playerCreating = true

    log('player created — loading', youtubeMusic.videoId)

    if (el.querySelector('iframe') && !sharedReady) {
      log('clearing orphan iframe (HMR reset)')
      el.innerHTML = ''
    }

    try {
      const player = new YT.Player(el, {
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

            log('player ready — playback may be requested', window.location.origin)

            if (pendingGestureKick) {
              pendingGestureKick = false
              resumeFromUserGesture()
            } else if (experienceStarted) {
              void startMusicWhenHomeVisible()
            } else {
              pendingAutoplayForExperience = true
              log('player ready — waiting for home screen before autoplay')
            }

            emitSync({ ready: true, loading: false })
            refreshPlayerSync()
            resolve(event.target)
          },
          onAutoplayBlocked: () => {
            logWarn('autoplay blocked by browser — trying muted')
            recordMusicDiag({ autoplayBlocked: true, event: 'onAutoplayBlocked' })
            if (userPausedByUser) return
            emitSync({ needsTapToPlay: true })
            runMutedAutoplay(sharedPlayer, YT).then((ok) => {
              autoplayAttemptFinished = isLivePlayerPlaying() || ok
              if (!ok) refreshPlayerSync()
              if (!audibleConfirmed) attachGestureUnlock(sharedPlayer, YT)
              updatePlaybackHints()
            })
          },
          onStateChange: (event) => {
            const { data } = event
            log('state', stateLabel(data, YT))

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
              if (isAudible) {
                audibleConfirmed = true
                emitSync({
                  userPlayPending: false,
                  playbackFailedInApp: false,
                  needsTapToPlay: false,
                })
                log('playback started (audible)')
              } else {
                log('playback started (muted — awaiting user gesture for sound)')
                if (
                  experienceStarted &&
                  !userPausedByUser &&
                  !isMobileBrowser()
                ) {
                  void tryPromoteToAudible(event.target, YT, 'onStatePlaying')
                }
              }
              emitSync({
                playing: true,
                loading: false,
                audible: isAudible,
              })
            } else if (data === YT.PlayerState.BUFFERING) {
              emitSync({
                playing: true,
                loading: true,
                audible: isAudiblePlayback(event.target, YT),
              })
            } else if (
              data === YT.PlayerState.PAUSED ||
              data === YT.PlayerState.ENDED
            ) {
              emitSync({ playing: false, audible: false, loading: false })
            }

            if (data === YT.PlayerState.ENDED && !userPausedByUser) {
              event.target.seekTo(0)
              requestPlayVideo(event.target, 'loop')
            }
          },
          onError: (event) => {
            handlePlayerError(event?.data)
          },
        },
      })
      sharedPlayer = player
    } catch (err) {
      playerCreating = false
      reject(err)
    }
  })
}

let playerInitAttempts = 0

export function ensurePlayerInitialized() {
  if (playerInitPromise) return playerInitPromise

  playerInitAttempts += 1
  recordMusicDiag({
    initCount: playerInitAttempts,
    event: `ensurePlayerInitialized #${playerInitAttempts}`,
  })

  playerInitPromise = (async () => {
    if (prefersPostMessageYouTubeEmbed()) {
      playerMode = 'postmessage'
      log('in-app browser — using YouTube embed postMessage player')
      await createPostMessagePlayerOnce()
      return sharedPlayer
    }
    playerMode = 'api'
    const YT = await loadYouTubeIframeAPI()
    await createPlayerOnce(YT)
    return sharedPlayer
  })().catch(async (err) => {
    if (playerMode === 'api' && isInAppBrowser()) {
      logWarn('IFrame API failed in-app — falling back to postMessage embed', err)
      playerInitPromise = null
      playerMode = 'postmessage'
      try {
        await createPostMessagePlayerOnce()
        return sharedPlayer
      } catch (fallbackErr) {
        logError('postMessage fallback failed', fallbackErr)
      }
    }
    playerInitPromise = null
    playerCreating = false
    logError('init failed', err)
    emitSync({ embedFailed: true, loading: false, needsTapToPlay: true })
    throw err
  })

  return playerInitPromise
}

/** Call when home is visible — single pipeline (avoids duplicate autoplay races). */
export function startMusicWhenHomeVisible() {
  experienceStarted = true
  if (!homeMusicPipelinePromise) {
    homeMusicPipelinePromise = runHomeMusicPipeline().finally(() => {
      homeMusicPipelinePromise = null
    })
  }
  return homeMusicPipelinePromise
}

async function runHomeMusicPipeline() {
  if (!experiencePlaybackScheduled) {
    experiencePlaybackScheduled = true
    log('home visible — starting music pipeline', {
      inApp: inAppLabelAtInit,
      origin: window.location.origin,
    })
  }

  try {
    await ensurePlayerInitialized()
  } catch (err) {
    logError('home pipeline init failed', err)
    emitSync({ needsTapToPlay: true })
    return
  }

  if (!sharedReady || !sharedPlayer || userPausedByUser) return

  pendingAutoplayForExperience = false
  log('playback requested — home visible')
  await attemptStartPlayback('home-visible')
  autoplayAttemptFinished = isLivePlayerPlaying() || autoplayAttemptFinished
  const YT = getYTNamespace()
  if (!audibleConfirmed && sharedPlayer && YT) {
    attachGestureUnlock(sharedPlayer, YT)
    if (!isMobileBrowser()) {
      void runDesktopAudibleBoost()
    }
  }
  if (!autoplayRetriesScheduled) scheduleAutoplayRetries()
  updatePlaybackHints()
}

/** Extra audible attempts on desktop after home (no mute). */
async function runDesktopAudibleBoost() {
  if (isMobileBrowser() || userPausedByUser || audibleConfirmed) return
  const YT = getYTNamespace()
  if (!sharedPlayer || !YT || playerMode === 'postmessage') return
  for (let i = 0; i < 8; i += 1) {
    if (audibleConfirmed || userPausedByUser) return
    startAudiblePlayback(sharedPlayer, `desktop-boost-${i}`, true)
    await wait(500)
    if (isAudiblePlayback(sharedPlayer, YT)) {
      audibleConfirmed = true
      refreshPlayerSync()
      removeGestureUnlockListeners()
      return
    }
  }
}

async function attemptStartPlayback(reason) {
  const YT = getYTNamespace()
  if (!sharedPlayer || !sharedReady || !YT || userPausedByUser) return false

  log('attemptStartPlayback:', reason)

  if (isAndroidDevice() || isIOSDevice()) {
    log('mobile playback path', {
      android: isAndroidDevice(),
      reason,
    })
    if (isLivePlayerPlaying()) {
      refreshPlayerSync()
      autoplayAttemptFinished = true
      if (!audibleConfirmed) attachGestureUnlock(sharedPlayer, YT)
      return true
    }
    autoplayRoutineStarted = true
    const ok = await runMutedAutoplay(sharedPlayer, YT)
    autoplayAttemptFinished = isLivePlayerPlaying()
    if (isLivePlayerPlaying() && !audibleConfirmed) {
      attachGestureUnlock(sharedPlayer, YT)
      log(
        isAndroidDevice()
          ? 'Android: muted playback running — tap music button for sound'
          : 'muted playback running — tap music button for sound',
      )
    }
    return ok || isLivePlayerPlaying()
  }

  if (isLivePlayerPlaying()) {
    if (!audibleConfirmed) {
      await tryPromoteToAudible(sharedPlayer, YT, `${reason}-already-playing`)
    }
    refreshPlayerSync()
    autoplayAttemptFinished = true
    return true
  }

  if (!audibleConfirmed) {
    startAudiblePlayback(sharedPlayer, `${reason} audible-first`, true)
    await wait(650)
    if (refreshPlayerSync() && isAudiblePlayback(sharedPlayer, YT)) {
      audibleConfirmed = true
      autoplayAttemptFinished = true
      autoplayRoutineStarted = true
      removeGestureUnlockListeners()
      return true
    }
  }

  autoplayRoutineStarted = true

  for (let i = 0; i < 4; i += 1) {
    startAudiblePlayback(sharedPlayer, `${reason}-desktop-${i}`, true)
    await wait(450)
    if (refreshPlayerSync() && isAudiblePlayback(sharedPlayer, YT)) {
      audibleConfirmed = true
      autoplayAttemptFinished = true
      removeGestureUnlockListeners()
      return true
    }
  }

  const ok = await runMutedAutoplay(sharedPlayer, YT)
  if (ok) {
    autoplayAttemptFinished = true
    await tryPromoteToAudible(sharedPlayer, YT, `${reason}-post-muted`)
    if (!audibleConfirmed) {
      await wait(400)
      await tryPromoteToAudible(sharedPlayer, YT, `${reason}-post-muted-2`)
    }
    if (!audibleConfirmed) attachGestureUnlock(sharedPlayer, YT)
    return true
  }

  if (!audibleConfirmed) attachGestureUnlock(sharedPlayer, YT)
  return false
}

function scheduleAutoplayRetries() {
  if (autoplayRetriesScheduled) return
  autoplayRetriesScheduled = true

  const retryDelays = isInAppBrowser()
    ? [1200, 3500]
    : isAndroidDevice()
      ? [900, 2200, 5000]
      : isIOSDevice()
        ? [1500, 4000]
        : [400, 1200, 2800]
  retryDelays.forEach((ms) => {
    const id = window.setTimeout(async () => {
      if (userPausedByUser || autoplayAttemptFinished) return
      if (isLivePlayerPlaying() && audibleConfirmed) {
        clearAutoplayRetryTimers()
        return
      }
      if (!sharedPlayer || !sharedReady) return
      log('home playback retry', { ms, inApp: inAppLabelAtInit })
      const ok = await attemptStartPlayback(`retry-${ms}`)
      if (ok || isLivePlayerPlaying()) {
        autoplayAttemptFinished = true
        clearAutoplayRetryTimers()
        updatePlaybackHints()
      }
    }, ms)
    autoplayRetryTimers.push(id)
  })
}

export function useYouTubePlayer() {
  const subscribed = useRef(true)

  const [ready, setReady] = useState(sharedReady)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(!sharedReady)
  const [embedFailed, setEmbedFailed] = useState(false)
  const [volume, setVolumeState] = useState(70)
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
      if (patch.volume !== undefined) setVolumeState(patch.volume)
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
    if (sharedReady) {
      onPatch({ ready: true, loading: false })
      refreshPlayerSync()
    }

    ensurePlayerInitialized().catch(() => {})

    return () => {
      subscribed.current = false
      syncSubscribers.delete(onPatch)
    }
  }, [])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || !sharedPlayer || !sharedReady) {
        return
      }
      if (userPausedByUser || !experienceStarted) return
      const YT = getYTNamespace()
      if (!YT) return
      if (isLivePlayerPlaying()) return
      if (audibleConfirmed) {
        startAudiblePlayback(sharedPlayer, 'visibility resume')
      } else {
        sharedPlayer.mute()
        requestPlayVideo(sharedPlayer, 'visibility muted resume')
      }
    }

    const onOrientation = () => {
      window.setTimeout(() => refreshPlayerSync(), 300)
    }

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('orientationchange', onOrientation)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('orientationchange', onOrientation)
    }
  }, [])

  const play = useCallback(() => resumeFromUserGesture(), [])
  const pause = useCallback(() => pausePlayback(), [])

  const toggle = useCallback(() => toggleMusicControl(), [])

  const setVolume = useCallback((value) => {
    const v = Math.max(0, Math.min(100, Math.round(value)))
    setVolumeState(v)
    if (!sharedPlayer || !sharedReady) return
    try {
      sharedPlayer.setVolume(v)
      if (v === 0) sharedPlayer.mute()
      else sharedPlayer.unMute()
      const isAudible =
        v > 0 && isAudiblePlayback(sharedPlayer, getYTNamespace())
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
    needsTapToPlay,
    userPlayPending,
    inAppLabel,
    showOpenInBrowser,
    playbackFailedInApp,
    play,
    pause,
    toggle,
    setVolume,
    mute,
    unmute,
  }
}