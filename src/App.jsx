import { AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import BirthdayCake from './components/BirthdayCake'
import BirthdayGiftMessage from './components/BirthdayGiftMessage'
import BirthdayMessage from './components/BirthdayMessage'
import Footer from './components/Footer'
import GiftSurprise from './components/GiftSurprise'
import Hero from './components/Hero'
import MemoriesGallery from './components/MemoriesGallery'
import MusicPlayer from './components/MusicPlayer'
import Navbar from './components/Navbar'
import PartyMessage from './components/PartyMessage'
import Preloader from './components/Preloader'

function App() {
  const [loading, setLoading] = useState(true)
  const experienceKey = 0

  return (
    <>
      <MusicPlayer showFloatingControls={!loading} />

      <AnimatePresence mode="wait">
        {loading && <Preloader key="preloader" onComplete={() => setLoading(false)} />}
      </AnimatePresence>

      {!loading && (
        <>
          <Navbar />
          <main>
            <Hero />
            <GiftSurprise resetKey={experienceKey} />
            <BirthdayMessage />
            <MemoriesGallery />
            <BirthdayCake resetKey={experienceKey} />
            <BirthdayGiftMessage />
            <PartyMessage />
          </main>
          <Footer />
        </>
      )}
    </>
  )
}

export default App