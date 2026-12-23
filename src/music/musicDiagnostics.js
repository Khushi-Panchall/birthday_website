import { isAndroidDevice, isIOSDevice } from '../utils/device'
import { getInAppBrowserLabel } from '../utils/inAppBrowser'

const state = {
  userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
  audioSource: 'youtube-embed',
  apiStatus: 'unknown',
  playerMode: 'unknown',
  playerReady: false,
  playerState: 'unknown',
  muted: 'unknown',
  audible: false,
  lastPlaybackRequest: '',
  lastTapAt: '',
  youtubeErrorCode: '',
  autoplayBlocked: false,
  verifyOutcome: '',
  embedFailed: false,
  playbackFailedInApp: false,
  initCount: 0,
  tapCount: 0,
  events: [],
}

function pushEvent(message) {
  const line = `${new Date().toISOString().slice(11, 19)} ${message}`
  state.events.unshift(line)
  if (state.events.length > 40) state.events.pop()
}

export function isMusicDiagnosticsEnabled() {
  if (typeof window === 'undefined') return false
  try {
    if (localStorage.getItem('dhruvMusicDebug') === '1') return true
    return new URLSearchParams(window.location.search).get('musicdebug') === '1'
  } catch {
    return false
  }
}

export function recordMusicDiag(patch) {
  if (!isMusicDiagnosticsEnabled() && !import.meta.env.DEV) return
  Object.assign(state, patch)
  if (patch.event) pushEvent(patch.event)
}

export function getMusicDiagnosticsSnapshot() {
  return {
    ...state,
    platform: {
      android: isAndroidDevice(),
      ios: isIOSDevice(),
      inApp: getInAppBrowserLabel(),
    },
    events: [...state.events],
  }
}

export function formatDiagnosticsForCopy(snapshot) {
  return JSON.stringify(snapshot, null, 2)
}