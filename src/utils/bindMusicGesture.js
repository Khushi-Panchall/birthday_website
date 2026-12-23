import { nudgeMusicFromSectionTouch } from '../hooks/useYouTubePlayer'

/** Helps unmute/resume on section taps — does not override user pause. */
export function onMusicTouchStart() {
  nudgeMusicFromSectionTouch()
}