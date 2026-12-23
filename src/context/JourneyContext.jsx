import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { ensureAudibleFromUserGesture } from '../hooks/useSpotifyPlayer'
import {
  JOURNEY_LAST_STEP,
  journeySteps,
  lastAccessibleSection,
  lastSectionForStep,
  navIdToPrimarySection,
  nextSectionAfter,
  orderedSections,
  sectionToStep,
  stepToNavId,
} from '../journey/journeyConfig'

const JourneyContext = createContext(null)

function scrollToId(sectionId, behavior = 'smooth') {
  const run = () => {
    const el = document.getElementById(sectionId)
    if (el) el.scrollIntoView({ behavior, block: 'start' })
  }
  if (behavior === 'smooth') {
    requestAnimationFrame(() => requestAnimationFrame(run))
  } else {
    run()
  }
}

function getMaxScrollY(maxUnlockedStep, finalSurpriseRevealed) {
  const lastId = lastAccessibleSection(maxUnlockedStep, finalSurpriseRevealed)
  const el = document.getElementById(lastId)
  if (!el) return 0
  const bottom = el.getBoundingClientRect().bottom + window.scrollY
  const pad = 8
  return Math.max(0, bottom - window.innerHeight + pad)
}

export function JourneyProvider({ children }) {
  const [maxUnlockedStep, setMaxUnlockedStep] = useState(0)
  const [currentStep, setCurrentStep] = useState(0)
  const [finalSurpriseRevealed, setFinalSurpriseRevealed] = useState(false)
  const maxUnlockedRef = useRef(0)
  const pendingScrollRef = useRef(null)
  const finalRevealedRef = useRef(false)
  maxUnlockedRef.current = maxUnlockedStep
  finalRevealedRef.current = finalSurpriseRevealed

  const isSectionUnlocked = useCallback(
    (sectionId) => {
      const step = sectionToStep(sectionId)
      if (step > maxUnlockedStep) return false
      if (sectionId === 'final-surprise' && !finalSurpriseRevealed) return false
      return true
    },
    [maxUnlockedStep, finalSurpriseRevealed],
  )

  const isNavUnlocked = useCallback(
    (navId) => {
      const step = journeySteps.find((s) => s.navId === navId)?.step ?? 0
      if (step > maxUnlockedStep) return false
      if (navId === 'final-surprise' && !finalSurpriseRevealed) return false
      return true
    },
    [maxUnlockedStep, finalSurpriseRevealed],
  )

  const goToSection = useCallback(
    (sectionId, { behavior = 'smooth', updateHash = true } = {}) => {
      const step = sectionToStep(sectionId)
      if (step > maxUnlockedRef.current) return false
      setCurrentStep(step)
      scrollToId(sectionId, behavior)
      if (updateHash) {
        const hashId = stepToNavId(step)
        if (window.location.hash !== `#${hashId}`) {
          window.history.pushState({ journeyStep: step }, '', `#${hashId}`)
        }
      }
      return true
    },
    [],
  )

  const navigateToNav = useCallback(
    (navId) => {
      if (!isNavUnlocked(navId)) return false
      const target = navIdToPrimarySection(navId)
      return goToSection(target)
    },
    [goToSection, isNavUnlocked],
  )

  const unlockStep = useCallback((step) => {
    setMaxUnlockedStep((prev) => Math.min(JOURNEY_LAST_STEP, Math.max(prev, step)))
  }, [])

  const celebrate = useCallback(() => {
    ensureAudibleFromUserGesture()
    pendingScrollRef.current = 'surprise'
    unlockStep(1)
    setCurrentStep(1)
    window.history.pushState({ journeyStep: 1 }, '', '#surprise')
  }, [unlockStep])

  const advanceFromSection = useCallback(
    (sectionId) => {
      const nextId = nextSectionAfter(sectionId)
      if (!nextId) return
      const nextStep = sectionToStep(nextId)
      pendingScrollRef.current = nextId
      unlockStep(nextStep)
      setCurrentStep(nextStep)
      window.history.pushState({ journeyStep: nextStep }, '', `#${stepToNavId(nextStep)}`)
    },
    [unlockStep],
  )

  const revealFinalSurprise = useCallback(() => {
    if (maxUnlockedRef.current < 5) return
    setFinalSurpriseRevealed(true)
    finalRevealedRef.current = true
    pendingScrollRef.current = 'final-surprise'
    setCurrentStep(5)
    window.history.pushState({ journeyStep: 5 }, '', '#final-surprise')
  }, [])

  useEffect(() => {
    const target = pendingScrollRef.current
    if (!target) return undefined

    const tryScroll = () => {
      const el = document.getElementById(target)
      if (el) {
        pendingScrollRef.current = null
        scrollToId(target)
        return true
      }
      return false
    }
    if (tryScroll()) return undefined
    const id = window.setInterval(() => {
      if (tryScroll()) window.clearInterval(id)
    }, 32)
    const timeout = window.setTimeout(() => window.clearInterval(id), 2000)
    return () => {
      window.clearInterval(id)
      window.clearTimeout(timeout)
    }
  }, [maxUnlockedStep, finalSurpriseRevealed])

  useEffect(() => {
    if (!finalSurpriseRevealed || pendingScrollRef.current !== 'final-surprise') {
      return undefined
    }
    const tryScroll = () => {
      const el = document.getElementById('final-surprise')
      if (el) {
        pendingScrollRef.current = null
        scrollToId('final-surprise')
        return true
      }
      return false
    }
    if (tryScroll()) return undefined
    const id = window.setInterval(() => {
      if (tryScroll()) window.clearInterval(id)
    }, 32)
    const timeout = window.setTimeout(() => window.clearInterval(id), 2000)
    return () => {
      window.clearInterval(id)
      window.clearTimeout(timeout)
    }
  }, [finalSurpriseRevealed])

  useEffect(() => {
    if (maxUnlockedStep === 0) {
      window.scrollTo(0, 0)
      if (window.location.hash && window.location.hash !== '#home') {
        window.history.replaceState({ journeyStep: 0 }, '', '#home')
      }
    }
  }, [maxUnlockedStep])

  useEffect(() => {
    const lockHome = () => maxUnlockedRef.current === 0
    const touch = { y: 0, tracking: false }

    const onWheel = (e) => {
      if (lockHome()) {
        e.preventDefault()
        return
      }
      const maxY = getMaxScrollY(maxUnlockedRef.current, finalRevealedRef.current)
      if (window.scrollY >= maxY - 2 && e.deltaY > 0) e.preventDefault()
    }

    const onTouchStart = (e) => {
      if (e.touches.length !== 1) return
      touch.y = e.touches[0].clientY
      touch.tracking = true
    }

    const onTouchEnd = () => {
      touch.tracking = false
    }

    const onTouchMove = (e) => {
      if (lockHome()) {
        e.preventDefault()
        return
      }
      if (!touch.tracking || e.touches.length !== 1) return
      const maxY = getMaxScrollY(maxUnlockedRef.current, finalRevealedRef.current)
      const deltaY = touch.y - e.touches[0].clientY
      if (deltaY > 0 && window.scrollY >= maxY - 6) {
        e.preventDefault()
      }
    }

    const onKeyDown = (e) => {
      const keysDown = ['ArrowDown', 'PageDown', ' ']
      if (!keysDown.includes(e.key)) return
      if (lockHome()) {
        e.preventDefault()
        return
      }
      const maxY = getMaxScrollY(maxUnlockedRef.current, finalRevealedRef.current)
      if (window.scrollY >= maxY - 4) e.preventDefault()
    }

    const clamp = () => {
      if (maxUnlockedRef.current === 0) {
        if (window.scrollY !== 0) window.scrollTo(0, 0)
        return
      }
      const maxY = getMaxScrollY(maxUnlockedRef.current, finalRevealedRef.current)
      if (window.scrollY > maxY) window.scrollTo({ top: maxY, behavior: 'auto' })
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchEnd, { passive: true })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('scroll', clamp, { passive: true })

    const root = document.documentElement
    if (maxUnlockedStep === 0) {
      root.classList.add('journey-home-locked')
      root.style.overflow = 'hidden'
      document.body.style.overflow = 'hidden'
    } else {
      root.classList.remove('journey-home-locked')
      root.style.overflow = ''
      document.body.style.overflow = ''
    }

    clamp()

    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('scroll', clamp)
      document.documentElement.classList.remove('journey-home-locked')
      document.documentElement.style.overflow = ''
      document.body.style.overflow = ''
    }
  }, [maxUnlockedStep, finalSurpriseRevealed])

  useEffect(() => {
    const syncFromScroll = () => {
      const offset = 140
      let activeSection = orderedSections[0]
      for (const id of orderedSections) {
        if (!isSectionUnlocked(id)) break
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= offset) activeSection = id
      }
      setCurrentStep(sectionToStep(activeSection))
    }

    window.addEventListener('scroll', syncFromScroll, { passive: true })
    syncFromScroll()
    return () => window.removeEventListener('scroll', syncFromScroll)
  }, [isSectionUnlocked, maxUnlockedStep, finalSurpriseRevealed])

  useEffect(() => {
    const onPop = () => {
      const hash = window.location.hash.replace('#', '')
      if (!hash) {
        goToSection('home', { behavior: 'auto', updateHash: false })
        return
      }
      const step =
        journeySteps.find((s) => s.navId === hash)?.step ?? sectionToStep(hash)
      if (step <= maxUnlockedRef.current) {
        const target = navIdToPrimarySection(hash) || hash
        goToSection(target, { behavior: 'auto', updateHash: false })
      } else {
        window.history.replaceState(
          { journeyStep: maxUnlockedRef.current },
          '',
          `#${stepToNavId(maxUnlockedRef.current)}`,
        )
        goToSection(
          lastAccessibleSection(maxUnlockedRef.current, finalRevealedRef.current),
          {
            behavior: 'auto',
            updateHash: false,
          },
        )
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [goToSection])

  useEffect(() => {
    const hash = window.location.hash.replace('#', '')
    if (hash && hash !== 'home') {
      window.history.replaceState({ journeyStep: 0 }, '', '#home')
    }
    window.scrollTo(0, 0)
  }, [])

  const value = useMemo(
    () => ({
      maxUnlockedStep,
      currentStep,
      isSectionUnlocked,
      isNavUnlocked,
      celebrate,
      advanceFromSection,
      revealFinalSurprise,
      finalSurpriseRevealed,
      navigateToNav,
      goToSection,
    }),
    [
      maxUnlockedStep,
      currentStep,
      isSectionUnlocked,
      isNavUnlocked,
      celebrate,
      advanceFromSection,
      revealFinalSurprise,
      finalSurpriseRevealed,
      navigateToNav,
      goToSection,
    ],
  )

  return <JourneyContext.Provider value={value}>{children}</JourneyContext.Provider>
}

export function useJourney() {
  const ctx = useContext(JourneyContext)
  if (!ctx) throw new Error('useJourney must be used within JourneyProvider')
  return ctx
}