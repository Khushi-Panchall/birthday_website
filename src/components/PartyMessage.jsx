import { motion } from 'framer-motion'
import { useState } from 'react'
import { partyMessage } from '../data/birthdayData'
import { onMusicTouchStart } from '../utils/bindMusicGesture'
import { fireGoldConfetti } from '../utils/confetti'
import ParticleBackground from './ParticleBackground'

export default function PartyMessage() {
  const [revealed, setRevealed] = useState(false)

  const handleParty = () => {
    fireGoldConfetti({ particleCount: 140, spread: 100, startVelocity: 42 })
    setRevealed(true)
  }

  return (
    <section
      id="final-surprise"
      className="relative flex min-h-[85vh] flex-col items-center justify-center overflow-hidden px-4 py-24 text-center"
    >
      <div className="absolute inset-0 bg-bg-primary" />
      <ParticleBackground />

      <motion.div
        className="relative z-10 mx-auto max-w-2xl"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
      >
        <motion.h2
          className="font-display mb-6 text-3xl md:text-5xl"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <span className="text-gold-gradient">{partyMessage.heading}</span>
        </motion.h2>

        <motion.p
          className="font-display mb-4 text-xl text-gold-light md:text-3xl"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.15 }}
        >
          {partyMessage.main}
        </motion.p>

        <motion.p
          className="mb-10 text-sm text-text-secondary md:text-lg"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.25 }}
        >
          {partyMessage.sub}
        </motion.p>

        <motion.button
          type="button"
          className="btn-premium"
          onTouchStart={onMusicTouchStart}
          onClick={handleParty}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.98 }}
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.35 }}
        >
          {partyMessage.button}
        </motion.button>

        {revealed && (
          <motion.div
            className="mt-10 space-y-3"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <p className="font-display text-lg text-gold-light md:text-2xl">
              {partyMessage.reveal}
            </p>
            <p className="text-sm text-text-secondary italic">
              {partyMessage.footnote}
            </p>
          </motion.div>
        )}
      </motion.div>
    </section>
  )
}