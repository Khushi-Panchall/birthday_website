import { nudgeMusicFromSectionTouch } from '../hooks/useSpotifyPlayer'

/** Helps unmute/resume on section taps — does not override user pause. */
export function onMusicTouchStart() {
  nudgeMusicFromSectionTouch()
}