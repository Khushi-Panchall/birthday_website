import { motion } from 'framer-motion'
import { ChevronRight, Gift } from 'lucide-react'
import { personalGiftMessage } from '../data/birthdayData'
import { useJourney } from '../context/JourneyContext'
import { onMusicTouchStart } from '../utils/bindMusicGesture'

export default function BirthdayGiftMessage() {
  const { revealFinalSurprise } = useJourney()

  return (
    <section
      id="gift-message"
      className="section-padding relative overflow-hidden bg-bg-secondary text-center"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(212,175,55,0.1),transparent_60%)]" />

      <motion.div
        className="relative z-10 mx-auto max-w-2xl px-2"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
      >
        <motion.div
          className="mx-auto mb-8 flex h-20 w-20 items-center justify-center rounded-full border border-gold/40 bg-gold/10"
          animate={{
            boxShadow: [
              '0 0 20px rgba(212,175,55,0.2)',
              '0 0 40px rgba(212,175,55,0.35)',
              '0 0 20px rgba(212,175,55,0.2)',
            ],
          }}
          transition={{ duration: 2.5, repeat: Infinity }}
        >
          <motion.div
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <Gift className="text-gold" size={36} strokeWidth={1.5} />
          </motion.div>
        </motion.div>

        <motion.h2
          className="font-display mb-10 text-2xl md:text-4xl"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <span className="text-gold-gradient">{personalGiftMessage.heading}</span>
        </motion.h2>

        <div className="glass-card gold-glow mx-auto space-y-4 rounded-sm p-8 text-left md:p-10">
          {personalGiftMessage.lines.map((line, i) => (
            <motion.p
              key={i}
              className="text-sm leading-relaxed text-white/90 md:text-base md:text-center"
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.15 + i * 0.12 }}
            >
              {line}
            </motion.p>
          ))}
        </div>

        <motion.div
          className="mt-12 flex justify-center md:mt-14"
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45, delay: 0.15 }}
        >
          <motion.button
            type="button"
            className="btn-premium gap-2"
            onTouchStart={onMusicTouchStart}
            onClick={revealFinalSurprise}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            {personalGiftMessage.oneMoreThingButton}
            <ChevronRight size={16} strokeWidth={2.5} />
          </motion.button>
        </motion.div>
      </motion.div>
    </section>
  )
}