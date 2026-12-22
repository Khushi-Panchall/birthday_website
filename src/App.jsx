import { AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import BirthdayCake from './components/BirthdayCake'
import BirthdayGiftMessage from './components/BirthdayGiftMessage'
import BirthdayMessage from './components/BirthdayMessage'
import Footer from './components/Footer'
import GiftSurprise from './components/GiftSurprise'
import Hero from './components/Hero'
import JourneyProgress from './components/JourneyProgress'
import JourneySectionGate from './components/JourneySectionGate'
import MemoriesGallery from './components/MemoriesGallery'
import MusicPlayer from './components/MusicPlayer'
import Navbar from './components/Navbar'
import PartyMessage from './components/PartyMessage'
import Preloader from './components/Preloader'
import { JourneyProvider, useJourney } from './context/JourneyContext'

function ExperienceContent() {
  const { isSectionUnlocked } = useJourney()
  const experienceKey = 0

  return (
    <>
      <Navbar />
      <JourneyProgress />
      <main>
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

  return (
    <>
      <MusicPlayer showFloatingControls={!loading} />

      <AnimatePresence mode="wait">
        {loading && <Preloader key="preloader" onComplete={() => setLoading(false)} />}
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