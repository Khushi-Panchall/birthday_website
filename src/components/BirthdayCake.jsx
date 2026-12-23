import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { fireGoldConfetti } from '../utils/confetti'
import { onMusicTouchStart } from '../utils/bindMusicGesture'
import JourneyContinue from './JourneyContinue'

function Candle({ lit, index }) {
  return (
    <div className="flex flex-col items-center" style={{ marginLeft: index > 0 ? 12 : 0 }}>
      <motion.div
        className="relative mb-1 h-5 w-1 rounded-full bg-gradient-to-b from-gold-light to-gold"
        animate={lit ? { opacity: 1 } : { opacity: 0.4 }}
      />
      <AnimatePresence>
        {lit && (
          <motion.div
            className="relative h-6 w-4"
            exit={{ opacity: 0, scale: 0 }}
            initial={{ opacity: 1 }}
          >
            <motion.div
              className="absolute bottom-0 left-1/2 h-5 w-3 -translate-x-1/2 rounded-full bg-gradient-to-t from-orange-500 via-yellow-300 to-yellow-100"
              style={{ transformOrigin: 'bottom center' }}
              animate={{ scaleY: [1, 1.2, 0.95, 1], scaleX: [1, 0.9, 1.05, 1] }}
              transition={{ duration: 0.5, repeat: Infinity }}
            />
            <motion.div
              className="absolute -top-1 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-yellow-200/80 blur-sm"
              animate={{ opacity: [0.6, 1, 0.6] }}
              transition={{ duration: 0.4, repeat: Infinity }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function BirthdayCake({ resetKey }) {
  const [lit, setLit] = useState(true)
  const [wished, setWished] = useState(false)
  const [particles, setParticles] = useState(false)

  useEffect(() => {
    setLit(true)
    setWished(false)
    setParticles(false)
  }, [resetKey])

  const blowCandles = () => {
    if (wished) return
    setLit(false)
    setParticles(true)
    fireGoldConfetti({ particleCount: 100, spread: 90 })
    setTimeout(() => setWished(true), 800)
  }

  const reset = () => {
    setLit(true)
    setWished(false)
    setParticles(false)
  }

  return (
    <section
      id="cake"
      className="section-padding relative overflow-hidden bg-bg-secondary text-center"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_60%,rgba(212,175,55,0.1),transparent_55%)]" />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="relative z-10 mx-auto max-w-lg"
      >
        <h2 className="font-display mb-12 text-3xl md:text-5xl">
          <span className="text-gold-gradient">MAKE A WISH, DHRUV!</span>
        </h2>

        <div className="relative mx-auto mb-10 flex flex-col items-center">
          <div className="mb-2 flex justify-center">
            {[0, 1, 2, 3, 4].map((i) => (
              <Candle key={i} lit={lit} index={i} />
            ))}
          </div>

          <div className="relative w-56 rounded-t-lg bg-gradient-to-b from-[#2a2218] to-[#1a1510] px-4 py-6 shadow-inner ring-1 ring-gold/30 sm:w-64">
            <div className="absolute inset-x-6 top-3 h-1 rounded-full bg-gold/50" />
            <div className="flex justify-center gap-2 pt-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <motion.span
                  key={i}
                  className="h-2 w-2 rounded-full bg-gold"
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1.5, delay: i * 0.2, repeat: Infinity }}
                />
              ))}
            </div>
          </div>

          <div className="w-64 bg-gradient-to-b from-[#1c1812] to-[#12100c] py-8 ring-1 ring-gold/25 sm:w-72">
            <div className="mx-auto h-1 w-3/4 bg-gradient-to-r from-transparent via-gold/60 to-transparent" />
          </div>

          <div className="w-72 rounded-b-xl bg-gradient-to-b from-[#0f0e0c] to-[#050505] py-6 shadow-2xl ring-1 ring-gold/35 sm:w-80">
            <p className="font-display text-xs tracking-[0.4em] text-gold/80">28</p>
          </div>

          {particles && (
            <motion.div
              className="pointer-events-none absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {Array.from({ length: 20 }).map((_, i) => (
                <motion.span
                  key={i}
                  className="absolute h-1.5 w-1.5 rounded-full bg-gold-light"
                  style={{
                    left: `${30 + Math.random() * 40}%`,
                    top: `${20 + Math.random() * 40}%`,
                  }}
                  initial={{ opacity: 1, y: 0 }}
                  animate={{ opacity: 0, y: -80 }}
                  transition={{ duration: 1.2, delay: i * 0.05 }}
                />
              ))}
            </motion.div>
          )}
        </div>

        <AnimatePresence mode="wait">
          {!wished ? (
            <motion.button
              key="wish-btn"
              type="button"
              className="btn-premium"
              onTouchStart={onMusicTouchStart}
              onClick={blowCandles}
              whileHover={{ scale: 1.02 }}
              exit={{ opacity: 0 }}
            >
              Blow The Candles
            </motion.button>
          ) : (
            <motion.div
              key="wish-msg"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <p className="font-display text-2xl text-gold-light md:text-3xl">
                HOPE ALL YOUR WISHES COME TRUE!
              </p>
              <p className="text-sm text-text-secondary md:text-base">
                Wishing you a year full of good surprises and happy moments.
              </p>
              <button type="button" className="btn-outline-gold mt-4" onClick={reset}>
                Light Candles Again
              </button>
              <JourneyContinue sectionId="cake" className="mt-8" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </section>
  )
}