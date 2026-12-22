import { motion } from 'framer-motion'
import { useJourney } from '../context/JourneyContext'
import { journeySteps } from '../journey/journeyConfig'

export default function JourneyProgress() {
  const { currentStep, maxUnlockedStep, navigateToNav, isNavUnlocked } = useJourney()

  return (
    <motion.div
      className="pointer-events-none fixed left-0 right-0 top-[3.6rem] z-40 flex justify-center px-3 md:top-[3.85rem]"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6, duration: 0.5 }}
      aria-label="Birthday journey progress"
    >
      <h2 className="sr-only">Journey progress</h2>
      <div className="pointer-events-auto max-w-[min(100%,42rem)] overflow-x-auto rounded-full border border-gold/20 bg-bg-primary/88 px-3 py-2 shadow-lg shadow-black/40 backdrop-blur-md [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <ol className="flex items-center gap-1.5 whitespace-nowrap sm:gap-2">
          {journeySteps.map((item, index) => {
            const unlocked = isNavUnlocked(item.navId)
            const isCurrent = currentStep === item.step
            const num = String(item.step + 1).padStart(2, '0')

            return (
              <li key={item.navId} className="flex items-center gap-1.5 sm:gap-2">
                {index > 0 && (
                  <span
                    className="text-[8px] text-gold/35 sm:text-[9px]"
                    aria-hidden
                  >
                    →
                  </span>
                )}
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => unlocked && navigateToNav(item.navId)}
                  className={`rounded-full px-2 py-0.5 text-[8px] font-medium tracking-[0.14em] uppercase transition-colors sm:px-2.5 sm:text-[9px] ${
                    isCurrent
                      ? 'bg-gold/15 text-gold-light shadow-[0_0_12px_rgba(212,175,55,0.35)]'
                      : unlocked
                        ? 'text-text-secondary hover:text-gold/90'
                        : 'cursor-not-allowed text-text-secondary/40'
                  }`}
                >
                  <span className={isCurrent ? 'text-gold' : ''}>{num}</span>{' '}
                  <span className="hidden min-[420px]:inline">{item.progressShort}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>
    </motion.div>
  )
}