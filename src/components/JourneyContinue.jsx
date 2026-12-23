import { motion } from 'framer-motion'
import { ChevronRight } from 'lucide-react'
import { useJourney } from '../context/JourneyContext'
import { onMusicTouchStart } from '../utils/bindMusicGesture'

export default function JourneyContinue({
  sectionId,
  visible = true,
  label = 'Continue',
  className = '',
}) {
  const { advanceFromSection } = useJourney()

  if (!visible) return null

  return (
    <motion.div
      className={`mt-12 flex justify-center md:mt-14 ${className}`}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45, delay: 0.15 }}
    >
      <motion.button
        type="button"
        className="btn-premium gap-2"
        onTouchStart={onMusicTouchStart}
        onClick={() => advanceFromSection(sectionId)}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        {label}
        <ChevronRight size={16} strokeWidth={2.5} />
      </motion.button>
    </motion.div>
  )
}