import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { giftRevealMessage } from '../data/birthdayData'
import { fireGoldBurst } from '../utils/confetti'
import { onMusicTouchStart } from '../utils/bindMusicGesture'
import JourneyContinue from './JourneyContinue'

export default function GiftSurprise({ resetKey }) {
  const [opened, setOpened] = useState(false)
  const [opening, setOpening] = useState(false)

  useEffect(() => {
    setOpened(false)
    setOpening(false)
  }, [resetKey])

  const unwrap = () => {
    if (opened || opening) return
    setOpening(true)
    setTimeout(() => {
      fireGoldBurst()
      setOpened(true)
      setOpening(false)
    }, 1200)
  }

  return (
    <section
      id="surprise"
      className="section-padding relative flex flex-col items-center overflow-hidden bg-bg-secondary text-center"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.07),transparent_70%)]" />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.6 }}
        className="relative z-10 mx-auto max-w-3xl"
      >
        <h2 className="font-display mb-3 text-3xl md:text-5xl">
          <span className="text-gold-gradient">A LITTLE SURPRISE FOR YOU</span>
        </h2>
        <p className="mb-12 text-sm text-text-secondary md:text-base">
          Because a birthday deserves more than a plain old text message.
        </p>

        <div
          className="mx-auto mb-10 flex h-64 w-full max-w-xs items-center justify-center sm:h-72 sm:max-w-sm"
          style={{ perspective: '800px' }}
        >
          <motion.div
            className="relative h-48 w-40 sm:h-56 sm:w-48"
            animate={
              opening
                ? { rotateX: -25, scale: 1.05 }
                : opened
                  ? { rotateX: -35, y: -10 }
                  : { rotateX: 0 }
            }
            transition={{ duration: 0.8, ease: 'easeInOut' }}
            style={{ transformStyle: 'preserve-3d' }}
            whileHover={!opened && !opening ? { scale: 1.03, rotateY: 5 } : {}}
          >
            <div className="absolute inset-0 rounded-sm bg-gradient-to-br from-[#1a1a1a] to-[#0d0d0d] shadow-2xl ring-1 ring-gold/30">
              <div className="absolute top-0 left-1/2 h-full w-2 -translate-x-1/2 bg-gradient-to-b from-gold-light via-gold to-gold/60" />
              <div className="absolute top-1/2 left-0 h-3 w-full -translate-y-1/2 bg-gradient-to-r from-transparent via-gold to-transparent opacity-90" />
            </div>

            <motion.div
              className="absolute -top-4 left-0 h-10 w-full origin-bottom rounded-sm bg-gradient-to-br from-[#222] to-[#111] shadow-lg ring-1 ring-gold/40 sm:-top-5 sm:h-12"
              animate={
                opening || opened
                  ? { rotateX: -110, y: -20, opacity: opened ? 0.3 : 1 }
                  : { rotateX: 0 }
              }
              transition={{ duration: 1, ease: 'easeInOut' }}
              style={{ transformStyle: 'preserve-3d' }}
            >
              <div className="absolute top-1/2 left-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gold-light bg-gold/20 shadow-[0_0_20px_rgba(212,175,55,0.6)]" />
            </motion.div>

            <motion.div
              className="absolute -top-8 left-1/2 z-10 -translate-x-1/2 sm:-top-10"
              animate={opening ? { scale: 1.5, opacity: 0 } : {}}
              transition={{ duration: 0.6 }}
            >
              <div className="h-6 w-10 rounded-full border-2 border-gold bg-gold/30 shadow-[0_0_15px_rgba(245,215,110,0.5)]" />
            </motion.div>

            {(opening || opened) && (
              <motion.div
                className="absolute inset-0 rounded-full bg-gold/30 blur-2xl"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 2.5, opacity: opened ? 0.6 : 1 }}
                transition={{ duration: 0.8 }}
              />
            )}
          </motion.div>
        </div>

        <AnimatePresence mode="wait">
          {!opened ? (
            <motion.button
              key="unwrap"
              type="button"
              className="btn-premium"
              onTouchStart={onMusicTouchStart}
              onClick={unwrap}
              disabled={opening}
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {opening ? 'Opening...' : 'Open Your Gift'}
            </motion.button>
          ) : (
            <motion.div
              key="message"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card gold-glow mx-auto max-w-lg rounded-sm p-8"
            >
              <p className="font-display text-lg leading-relaxed text-gold-light md:text-xl">
                {giftRevealMessage}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <JourneyContinue sectionId="surprise" visible={opened} />
      </motion.div>
    </section>
  )
}