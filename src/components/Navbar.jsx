import { motion, AnimatePresence } from 'framer-motion'
import { Lock, Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useJourney } from '../context/JourneyContext'
import { navLinks, siteConfig } from '../data/birthdayData'
import { sectionToStep } from '../journey/journeyConfig'
import { onMusicTouchStart } from '../utils/bindMusicGesture'

const sectionIds = navLinks.map((l) => l.href.replace('#', ''))

export default function Navbar() {
  const { navigateToNav, isNavUnlocked, currentStep } = useJourney()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('home')
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40)

      const offset = 120
      let current = 'home'
      for (const id of sectionIds) {
        if (!isNavUnlocked(id) && id !== 'home') continue
        const el =
          id === 'final-surprise'
            ? document.getElementById('gift-message') ||
              document.getElementById('final-surprise')
            : document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= offset) {
          current = id
        }
        if (id === 'final-surprise') {
          const finalEl = document.getElementById('final-surprise')
          if (finalEl && finalEl.getBoundingClientRect().top <= offset) {
            current = id
          }
        }
      }
      setActive(current)
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [isNavUnlocked])

  useEffect(() => {
    const stepNav =
      navLinks.find((l) => sectionToStep(l.id) === currentStep)?.id ?? 'home'
    setActive(stepNav)
  }, [currentStep])

  const handleNav = (link) => {
    setOpen(false)
    if (!isNavUnlocked(link.id)) return
    navigateToNav(link.id)
  }

  const handleLogo = () => {
    setOpen(false)
    navigateToNav('home')
  }

  const linkClass = (link) => {
    const unlocked = isNavUnlocked(link.id)
    const isCurrent = sectionToStep(link.id) === currentStep
    return `inline-flex items-center gap-1 text-[10px] font-medium tracking-[0.12em] uppercase transition-colors xl:text-xs ${
      isCurrent
        ? 'text-gold-light'
        : unlocked
          ? 'text-text-secondary hover:text-white'
          : 'cursor-not-allowed text-text-secondary/35'
    }`
  }

  return (
    <header
      className={`site-header fixed left-0 right-0 top-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-bg-primary/92 shadow-lg shadow-black/50 backdrop-blur-md' : 'bg-transparent'
      }`}
    >
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 md:px-6">
        <button
          type="button"
          onTouchStart={onMusicTouchStart}
          onClick={handleLogo}
          className="font-display text-base tracking-[0.15em] text-gold md:text-lg"
        >
          {siteConfig.birthdayPerson.toUpperCase()}
        </button>

        <ul className="hidden items-center gap-4 lg:flex xl:gap-6">
          {navLinks.map((link) => (
            <li key={link.id}>
              <button
                type="button"
                onClick={() => handleNav(link)}
                disabled={!isNavUnlocked(link.id)}
                className={linkClass(link)}
                aria-disabled={!isNavUnlocked(link.id)}
              >
                {!isNavUnlocked(link.id) && (
                  <Lock size={10} className="opacity-70" aria-hidden />
                )}
                {link.label}
              </button>
            </li>
          ))}
        </ul>

        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/30 text-gold lg:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-gold/10 bg-bg-secondary/95 backdrop-blur-md lg:hidden"
          >
            <ul className="flex flex-col gap-1 px-4 py-4">
              {navLinks.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => handleNav(link)}
                    disabled={!isNavUnlocked(link.id)}
                    className={`flex w-full items-center gap-2 py-3 text-left text-xs tracking-[0.15em] uppercase ${
                      sectionToStep(link.id) === currentStep
                        ? 'text-gold'
                        : isNavUnlocked(link.id)
                          ? 'text-text-secondary'
                          : 'cursor-not-allowed text-text-secondary/40'
                    }`}
                  >
                    {!isNavUnlocked(link.id) && <Lock size={12} aria-hidden />}
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}