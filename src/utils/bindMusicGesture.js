import { kickPlaybackFromUserGesture } from '../hooks/useYouTubePlayer'

/** Run inside the same touch/click stack as the user action (Android-safe). */
export function bindMusicGesture(handler) {
  return (event) => {
    kickPlaybackFromUserGesture()
    handler?.(event)
  }
}

export function onMusicTouchStart() {
  kickPlaybackFromUserGesture()
}