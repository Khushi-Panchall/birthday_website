import { kickPlaybackFromUserGesture } from '../hooks/useYouTubePlayer'

/** Unmute/resume only when autoplay was muted — does not restart playback. */
export function onMusicTouchStart() {
  kickPlaybackFromUserGesture()
}