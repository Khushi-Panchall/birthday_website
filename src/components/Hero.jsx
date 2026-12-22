import { motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { siteConfig } from '../data/birthdayData'
import ParticleBackground from './ParticleBackground'

export default function Hero() {
  const scrollToSurprise = () => {
    document.getElementById('surprise')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section
      id="home"
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 pt-24 pb-16 text-center"
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-bg-primary via-[#0a0a0a] to-bg-secondary" />
      <div className="pointer-events-none absolute top-1/4 left-1/2 h-[480px] w-[480px] -translate-x-1/2 rounded-full bg-gold/5 blur-[120px]" />
      <ParticleBackground />

      <motion.div
        className="relative z-10 mx-auto flex max-w-4xl flex-col items-center gap-6"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
      >
        <p className="text-[10px] tracking-[0.4em] text-gold/80 uppercase sm:text-xs">
          {siteConfig.projectName}
        </p>

        <h1 className="font-display text-5xl leading-tight tracking-wide sm:text-6xl md:text-7xl lg:text-8xl">
          <span className="text-gold-gradient">HEY DHRUV!</span>
        </h1>

        <h2 className="font-display text-xl text-white/95 sm:text-2xl md:text-3xl">
          IT&apos;S YOUR SPECIAL DAY!
        </h2>

        <p className="max-w-lg text-sm leading-relaxed text-text-secondary sm:text-base">
          Another year, another collection of memories. Let&apos;s make this one
          unforgettable.
        </p>

        <p className="text-xs tracking-[0.35em] text-gold sm:text-sm">
          {siteConfig.birthdayDateLabel}
        </p>

        <motion.button
          type="button"
          className="btn-premium mt-4"
          onClick={scrollToSurprise}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          Let&apos;s Celebrate
        </motion.button>
      </motion.div>

      <button
        type="button"
        onClick={scrollToSurprise}
        className="scroll-indicator relative z-10 mt-12 flex flex-col items-center gap-1 text-text-secondary"
        aria-label="Scroll to surprise"
      >
        <span className="text-[10px] tracking-[0.3em] uppercase">Scroll</span>
        <ChevronDown className="text-gold" size={24} />
      </button>
    </section>
  )
}