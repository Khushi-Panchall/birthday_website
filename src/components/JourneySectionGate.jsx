import { motion } from 'framer-motion'
import { useJourney } from '../context/JourneyContext'
import { sectionToStep } from '../journey/journeyConfig'

export default function JourneySectionGate({ sectionId, children }) {
  const { isSectionUnlocked, maxUnlockedStep } = useJourney()
  const unlocked = isSectionUnlocked(sectionId)
  const step = sectionToStep(sectionId)

  if (!unlocked) return null

  return (
    <motion.div
      key={`${sectionId}-${step <= maxUnlockedStep ? 'on' : 'off'}`}
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}