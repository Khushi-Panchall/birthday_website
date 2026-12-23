import { kickPlaybackFromUserGesture } from '../hooks/useYouTubePlayer'

/** First tap anywhere (or play control): unmute/resume without restarting. */
export function onMusicTouchStart() {
  kickPlaybackFromUserGesture()
}