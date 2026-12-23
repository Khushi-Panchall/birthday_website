import { motion } from 'framer-motion'
import { ExternalLink, Music, Pause, Play, Settings2, Volume2, VolumeX } from 'lucide-react'
import { useRef, useState } from 'react'
import { youtubeMusic } from '../data/birthdayData'
import {
  getIsMusicPlaying,
  pausePlayback,
  resumeFromUserGesture,
  useYouTubePlayer,
  YOUTUBE_MOUNT_ID,
} from '../hooks/useYouTubePlayer'
import { isMobileBrowser } from '../utils/device'

function SoundWaves() {
  return (
    <motion.div
      className="flex items-end gap-0.5"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      aria-hidden
    >
      {[0, 1, 2, 3].map((i) => (
        <motion.span
          key={i}
          className="w-0.5 rounded-full bg-gold"
          style={{ height: 10 }}
          animate={{ scaleY: [0.35, 1, 0.45, 0.9, 0.35] }}
          transition={{
            duration: 0.9,
            repeat: Infinity,
            delay: i * 0.12,
            ease: 'easeInOut',
          }}
        />
      ))}
    </motion.div>
  )
}

export default function MusicPlayer({ showFloatingControls = true }) {
  const {
    ready,
    playing,
    loading,
    embedFailed,
    volume,
    audible,
    setVolume,
    mute,
    unmute,
  } = useYouTubePlayer()

  const [expanded, setExpanded] = useState(false)
  const [muted, setMuted] = useState(false)
  const skipNextClickRef = useRef(false)

  const openOnYouTube = () => {
    window.open(youtubeMusic.watchUrl, '_blank', 'noopener,noreferrer')
  }

  const handleMainClick = () => {
    if (skipNextClickRef.current) {
      skipNextClickRef.current = false
      return
    }
    if (embedFailed) {
      openOnYouTube()
      return
    }
    if (!ready) return
    if (getIsMusicPlaying()) {
      pausePlayback()
      return
    }
    resumeFromUserGesture()
    setMuted(false)
  }

  /** Mobile: start/resume inside the touch gesture (never on pause). */
  const handleControlTouchStart = () => {
    if (embedFailed || !ready || getIsMusicPlaying()) return
    if (!isMobileBrowser()) return
    skipNextClickRef.current = true
    resumeFromUserGesture()
    setMuted(false)
    window.setTimeout(() => {
      skipNextClickRef.current = false
    }, 400)
  }

  const handleVolumeChange = (value) => {
    const v = parseInt(value, 10)
    setVolume(v)
    setMuted(v === 0)
  }

  const toggleMute = () => {
    if (muted || volume === 0) {
      unmute(70)
      setMuted(false)
    } else {
      mute()
      setMuted(true)
    }
  }

  return (
    <>
      <div
        className="yt-player-mount pointer-events-none fixed bottom-0 left-0 z-0 overflow-hidden"
        aria-hidden
        allow="autoplay; encrypted-media; picture-in-picture"
      >
        <div id={YOUTUBE_MOUNT_ID} title="YouTube background player" />
      </div>

      {showFloatingControls && (
        <motion.div
          className="music-floating-controls fixed z-50 flex flex-col items-end gap-2"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          {ready && playing && !loading && !embedFailed && (
            <motion.div
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-card mb-1 flex items-center gap-2 rounded-full px-3 py-1.5"
            >
              <SoundWaves />
              <span className="text-[10px] font-semibold tracking-wider text-gold uppercase">
                {audible ? 'Now playing 🎵' : 'Tap anywhere for sound 🎵'}
              </span>
            </motion.div>
          )}

          {expanded && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card mb-1 w-56 rounded-lg p-4 text-left shadow-xl"
            >
              {embedFailed ? (
                <div className="space-y-3">
                  <p className="text-xs leading-relaxed text-text-secondary">
                    This track can&apos;t play here. Open it on YouTube instead.
                  </p>
                  <button
                    type="button"
                    onClick={openOnYouTube}
                    className="btn-outline-gold flex w-full items-center justify-center gap-2 !py-2 text-[10px]"
                  >
                    <ExternalLink size={14} />
                    Open on YouTube
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs tracking-wider text-text-secondary uppercase">
                    Volume
                  </p>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={muted ? 0 : volume}
                    onChange={(e) => handleVolumeChange(e.target.value)}
                    disabled={!ready}
                    className="w-full accent-gold"
                    aria-label="Volume"
                  />
                  <button
                    type="button"
                    onClick={toggleMute}
                    disabled={!ready}
                    className="flex items-center gap-2 text-xs text-gold disabled:opacity-40"
                  >
                    {muted || volume === 0 ? (
                      <VolumeX size={16} />
                    ) : (
                      <Volume2 size={16} />
                    )}
                    {muted || volume === 0 ? 'Unmute' : 'Mute'}
                  </button>
                </div>
              )}
            </motion.div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/30 bg-bg-card/90 text-gold backdrop-blur-sm"
              aria-label="Music settings"
            >
              <Settings2 size={18} />
            </button>

            <motion.button
              type="button"
              onTouchStart={handleControlTouchStart}
              onClick={handleMainClick}
              disabled={loading && !embedFailed && !ready}
              className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-gold-light to-gold text-bg-primary shadow-[0_8px_28px_rgba(212,175,55,0.35)] disabled:opacity-70"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              aria-label={
                embedFailed
                  ? 'Open song on YouTube'
                  : playing
                    ? 'Pause music'
                    : 'Play music'
              }
            >
              {loading && !playing && !embedFailed && (
                <span className="absolute inset-0 animate-pulse rounded-full ring-2 ring-gold/40" />
              )}
              <motion.div
                animate={playing ? { rotate: 360 } : { rotate: 0 }}
                transition={
                  playing
                    ? { duration: 4, repeat: Infinity, ease: 'linear' }
                    : { duration: 0.3 }
                }
                className="flex items-center justify-center"
              >
                {playing && (
                  <motion.span
                    className="absolute inset-0 rounded-full border border-gold/25"
                    animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.15, 0.35] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                    aria-hidden
                  />
                )}
                {embedFailed ? (
                  <ExternalLink size={20} className="text-bg-primary" />
                ) : playing ? (
                  <Pause size={22} fill="currentColor" className="text-bg-primary" />
                ) : ready ? (
                  <Play
                    size={22}
                    fill="currentColor"
                    className="ml-0.5 text-bg-primary"
                  />
                ) : (
                  <Music size={22} className="text-bg-primary" strokeWidth={2} />
                )}
              </motion.div>
            </motion.button>
          </div>
        </motion.div>
      )}
    </>
  )
}