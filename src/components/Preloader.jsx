import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'

export default function Preloader({ onComplete }) {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    const duration = prefersReduced ? 400 : 1400
    const start = Date.now()

    const frame = () => {
      const elapsed = Date.now() - start
      const next = Math.min(100, (elapsed / duration) * 100)
      setProgress(next)
      if (next < 100) {
        requestAnimationFrame(frame)
      } else {
        setTimeout(onComplete, prefersReduced ? 0 : 200)
      }
    }
    requestAnimationFrame(frame)
  }, [onComplete])

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-bg-primary"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6, ease: 'easeInOut' }}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 24 }).map((_, i) => (
          <motion.span
            key={i}
            className="absolute h-1 w-1 rounded-full bg-gold/40"
            style={{
              left: `${(i * 17 + 7) % 100}%`,
              top: `${(i * 23 + 11) % 100}%`,
            }}
            animate={{
              opacity: [0.2, 0.8, 0.2],
              y: [0, -12, 0],
            }}
            transition={{
              duration: 2 + (i % 3),
              repeat: Infinity,
              delay: i * 0.08,
            }}
          />
        ))}
      </div>

      <motion.p
        className="font-display mb-8 text-center text-sm tracking-[0.35em] text-text-secondary md:text-base"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        PREPARING SOMETHING SPECIAL...
      </motion.p>

      <div className="relative h-[2px] w-48 max-w-[70vw] overflow-hidden rounded-full bg-white/10 md:w-64">
        <motion.div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-gold/40 via-gold to-gold-light"
          style={{ width: `${progress}%` }}
        />
      </div>
    </motion.div>
  )
}