import { useEffect, useState } from 'react'
import {
  formatDiagnosticsForCopy,
  getMusicDiagnosticsSnapshot,
  isMusicDiagnosticsEnabled,
} from '../music/musicDiagnostics'

export default function MusicDiagnosticsPanel() {
  const [open, setOpen] = useState(true)
  const [snap, setSnap] = useState(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!isMusicDiagnosticsEnabled()) return undefined
    const tick = () => setSnap(getMusicDiagnosticsSnapshot())
    tick()
    const id = window.setInterval(tick, 800)
    return () => window.clearInterval(id)
  }, [])

  if (!isMusicDiagnosticsEnabled() || !snap) return null

  const copy = async () => {
    const text = formatDiagnosticsForCopy(snap)
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      /* ignore */
    }
  }

  return (
    <div
      className="fixed left-2 z-[60] max-h-[55vh] w-[min(100%,20rem)] overflow-auto rounded-lg border border-gold/40 bg-bg-primary/95 p-3 text-[10px] text-text-secondary shadow-xl backdrop-blur-md"
      style={{ bottom: 'max(5.5rem, env(safe-area-inset-bottom))' }}
    >
      <DiagnosticsHeader open={open} setOpen={setOpen} />
      {open && (
        <div className="space-y-1 font-mono leading-relaxed">
          <Row k="inApp" v={String(snap.platform.inApp)} />
          <Row k="android" v={String(snap.platform.android)} />
          <Row k="source" v={snap.audioSource} />
          <Row k="apiStatus" v={snap.apiStatus} />
          <Row k="playerMode" v={snap.playerMode} />
          <Row k="ready" v={String(snap.playerReady)} />
          <Row k="state" v={snap.playerState} />
          <Row k="muted" v={snap.muted} />
          <Row k="audible" v={String(snap.audible)} />
          <Row k="lastRequest" v={snap.lastPlaybackRequest || '—'} />
          <Row k="lastTap" v={snap.lastTapAt || '—'} />
          <Row k="ytError" v={snap.youtubeErrorCode || '—'} />
          <Row k="autoplayBlocked" v={String(snap.autoplayBlocked)} />
          <Row k="verify" v={snap.verifyOutcome || '—'} />
          <Row k="embedFailed" v={String(snap.embedFailed)} />
          <Row k="inAppFailFlag" v={String(snap.playbackFailedInApp)} />
          <Row k="taps" v={String(snap.tapCount)} />
          <p className="mt-2 text-[9px] text-gold/80">
            Enable: ?musicdebug=1 or localStorage dhruvMusicDebug=1
          </p>
          <button
            type="button"
            onClick={copy}
            className="mt-2 w-full rounded border border-gold/30 py-1.5 text-[10px] font-medium text-gold"
          >
            {copied ? 'Copied!' : 'Copy diagnostics'}
          </button>
          <div className="mt-2 max-h-24 overflow-y-auto border-t border-gold/10 pt-1 text-[9px]">
            {snap.events.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function Row({ k, v }) {
  return (
    <div className="flex gap-2">
      <span className="w-24 shrink-0 text-gold/90">{k}</span>
      <span className="break-all text-text-secondary">{v}</span>
    </div>
  )
}

function DiagnosticsHeader({ open, setOpen }) {
  return (
    <button
      type="button"
      onClick={() => setOpen((o) => !o)}
      className="mb-2 flex w-full items-center justify-between text-left text-[11px] font-semibold text-gold"
    >
      Music diagnostics
      <span>{open ? '−' : '+'}</span>
    </button>
  )
}