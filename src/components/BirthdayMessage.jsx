import { motion, useInView } from 'framer-motion'
import { useRef } from 'react'
import { birthdayMessage } from '../data/birthdayData'
import JourneyContinue from './JourneyContinue'

const sentences = birthdayMessage.paragraphs

const LINE_STAGGER = 0.85

function GoldenSweep({ children, delay, isFinal, active }) {
  return (
    <motion.span className="relative block overflow-hidden py-1">
      <motion.span
        className={`relative z-10 block ${
          isFinal ? 'font-display text-lg text-gold-light md:text-xl' : ''
        }`}
        initial={false}
        animate={
          active
            ? { opacity: 1, y: 0, filter: 'brightness(1)' }
            : { opacity: 0, y: 14, filter: 'brightness(0.85)' }
        }
        transition={{
          delay: active ? delay : 0,
          duration: 0.65,
          ease: [0.22, 1, 0.36, 1],
        }}
        style={
          isFinal && active
            ? { textShadow: '0 0 32px rgba(212, 175, 55, 0.35)' }
            : undefined
        }
      >
        {children}
      </motion.span>
      {active && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-r from-transparent via-gold/35 to-transparent"
          initial={{ x: '-110%' }}
          animate={{ x: '110%' }}
          transition={{
            delay: delay + 0.15,
            duration: isFinal ? 1.4 : 1.1,
            ease: 'easeInOut',
          }}
        />
      )}
      {isFinal && active && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.45, 0] }}
          transition={{
            delay: delay + 0.2,
            duration: 1.6,
            ease: 'easeOut',
          }}
          style={{
            boxShadow: 'inset 0 0 40px rgba(212, 175, 55, 0.15)',
          }}
        />
      )}
    </motion.span>
  )
}

function CornerOrnament({ className }) {
  return (
    <span
      className={`pointer-events-none absolute h-8 w-8 border-gold/50 md:h-10 md:w-10 ${className}`}
      aria-hidden
    />
  )
}

function LetterParticles() {
  const specks = [
    { x: '6%', y: '20%', d: 0 },
    { x: '94%', y: '25%', d: 0.5 },
    { x: '4%', y: '75%', d: 1 },
    { x: '96%', y: '68%', d: 0.3 },
  ]
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {specks.map((s, i) => (
        <motion.span
          key={i}
          className="absolute h-1 w-1 rounded-full bg-gold/40"
          style={{ left: s.x, top: s.y, boxShadow: '0 0 10px rgba(212,175,55,0.4)' }}
          animate={{ opacity: [0.2, 0.65, 0.2], y: [0, -8, 0] }}
          transition={{ duration: 4, repeat: Infinity, delay: s.d }}
        />
      ))}
    </div>
  )
}

export default function BirthdayMessage() {
  const letterRef = useRef(null)
  const letterInView = useInView(letterRef, { once: true, margin: '-80px' })
  const baseDelay = 0.35

  return (
    <section
      id="wishes"
      className="section-padding relative overflow-hidden bg-[#050505]"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,rgba(212,175,55,0.06),transparent_60%)]" />

      <motion.div
        className="relative z-10 mx-auto mb-10 text-center md:mb-14"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.65 }}
      >
        <h2
          className="font-display text-4xl tracking-[0.06em] sm:text-5xl md:text-6xl"
          style={{ textShadow: '0 0 40px rgba(212, 175, 55, 0.22)' }}
        >
          <span className="text-gold-gradient">{birthdayMessage.heading}</span>
        </h2>
        <motion.div
          className="mx-auto mt-7 flex items-center justify-center gap-3"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.25, duration: 0.5 }}
        >
          <span className="h-px w-14 bg-gradient-to-r from-transparent to-gold/60" />
          <span className="h-1 w-1 rounded-full bg-gold/80" />
          <span className="h-px w-14 bg-gradient-to-l from-transparent to-gold/60" />
        </motion.div>
      </motion.div>

      <div className="relative z-10 mx-auto max-w-2xl px-2 sm:px-4">
        <LetterParticles />

        <motion.article
          ref={letterRef}
          className="relative mx-auto rounded-sm border border-gold/30 bg-[#121212] px-4 py-8 shadow-[0_20px_60px_rgba(0,0,0,0.55),0_0_48px_rgba(212,175,55,0.08)] min-[400px]:px-6 min-[400px]:py-10 sm:px-10 sm:py-12 md:px-12 md:py-14"
          initial={{ opacity: 0, y: 36, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          style={{
            backgroundImage:
              'linear-gradient(160deg, rgba(212,175,55,0.04) 0%, transparent 42%, rgba(20,20,20,1) 100%)',
          }}
        >
          <CornerOrnament className="left-3 top-3 border-l border-t md:left-4 md:top-4" />
          <CornerOrnament className="right-3 top-3 border-r border-t md:right-4 md:top-4" />
          <CornerOrnament className="bottom-3 left-3 border-b border-l md:bottom-4 md:left-4" />
          <CornerOrnament className="bottom-3 right-3 border-b border-r md:bottom-4 md:right-4" />

          <motion.p
            className="font-display mb-8 text-xl text-gold-light md:mb-10 md:text-2xl"
            initial={{ opacity: 0 }}
            animate={letterInView ? { opacity: 1 } : { opacity: 0 }}
            transition={{ delay: letterInView ? baseDelay : 0, duration: 0.5 }}
          >
            Dear Dhruv,
          </motion.p>

          <div className="space-y-5 text-left text-sm leading-[1.85] text-white/90 sm:text-base md:space-y-6 md:text-[1.0625rem]">
            {sentences.map((line, index) => {
              const isFinal = index === sentences.length - 1
              const delay = baseDelay + 0.25 + index * LINE_STAGGER
              return (
                <p key={index}>
                  <GoldenSweep delay={delay} isFinal={isFinal} active={letterInView}>
                    {line}
                  </GoldenSweep>
                </p>
              )
            })}
          </div>

          <motion.div
            className="mt-10 border-t border-gold/15 pt-8 text-right md:mt-12"
            initial={{ opacity: 0, y: 12 }}
            animate={
              letterInView
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: 12 }
            }
            transition={{
              delay: letterInView
                ? baseDelay + 0.25 + sentences.length * LINE_STAGGER + 0.35
                : 0,
              duration: 0.6,
            }}
          >
            <p className="text-sm text-text-secondary italic sm:text-base">
              {birthdayMessage.signOff}
            </p>
            <p className="font-display mt-3 text-lg text-gold-light md:text-xl">
              {birthdayMessage.signature}
            </p>
          </motion.div>
        </motion.article>

        <JourneyContinue sectionId="wishes" className="pb-4" />
      </div>
    </section>
  )
}