import { AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import BirthdayCake from './components/BirthdayCake'
import BirthdayGiftMessage from './components/BirthdayGiftMessage'
import BirthdayMessage from './components/BirthdayMessage'
import Footer from './components/Footer'
import GiftSurprise from './components/GiftSurprise'
import Hero from './components/Hero'
import JourneySectionGate from './components/JourneySectionGate'
import MemoriesGallery from './components/MemoriesGallery'
import MusicPlayer from './components/MusicPlayer'
import Navbar from './components/Navbar'
import PartyMessage from './components/PartyMessage'
import Preloader from './components/Preloader'
import { JourneyProvider, useJourney } from './context/JourneyContext'
import {
  bootstrapYouTubeMusicEarly,
  notifyExperienceStarted,
} from './hooks/useYouTubePlayer'

function ExperienceContent() {
  const { isSectionUnlocked } = useJourney()
  const experienceKey = 0

  return (
    <>
      <Navbar />
      <main className="site-main">
        <JourneySectionGate sectionId="home">
          <Hero />
        </JourneySectionGate>
        <JourneySectionGate sectionId="surprise">
          <GiftSurprise resetKey={experienceKey} />
        </JourneySectionGate>
        <JourneySectionGate sectionId="wishes">
          <BirthdayMessage />
        </JourneySectionGate>
        <JourneySectionGate sectionId="memories">
          <MemoriesGallery />
        </JourneySectionGate>
        <JourneySectionGate sectionId="cake">
          <BirthdayCake resetKey={experienceKey} />
        </JourneySectionGate>
        <JourneySectionGate sectionId="gift-message">
          <BirthdayGiftMessage />
        </JourneySectionGate>
        <JourneySectionGate sectionId="final-surprise">
          <PartyMessage />
        </JourneySectionGate>
      </main>
      {isSectionUnlocked('final-surprise') && <Footer />}
    </>
  )
}

function App() {
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    bootstrapYouTubeMusicEarly().catch((err) => {
      console.warn('[DhruvMusic] early API bootstrap failed', err)
    })
  }, [])

  const finishPreloader = () => {
    setLoading(false)
  }

  useEffect(() => {
    if (loading) return undefined
    let cancelled = false
    const startMusic = () => {
      if (!cancelled) notifyExperienceStarted()
    }
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(startMusic)
    })
    const retry = window.setTimeout(startMusic, 800)
    return () => {
      cancelled = true
      cancelAnimationFrame(id)
      window.clearTimeout(retry)
    }
  }, [loading])

  return (
    <>
      <MusicPlayer showFloatingControls={!loading} />

      <AnimatePresence mode="wait">
        {loading && <Preloader key="preloader" onComplete={finishPreloader} />}
      </AnimatePresence>

      {!loading && (
        <JourneyProvider>
          <ExperienceContent />
        </JourneyProvider>
      )}
    </>
  )
}

export default App