import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useCallback, useEffect, useRef } from 'react'
import MemoryImage from './MemoryImage'

export default function PhotoLightbox({ items, index, onClose, onChange }) {
  const memory = items[index]
  const touchStartX = useRef(null)

  const goPrev = useCallback(() => {
    onChange((index - 1 + items.length) % items.length)
  }, [index, items.length, onChange])

  const goNext = useCallback(() => {
    onChange((index + 1) % items.length)
  }, [index, items.length, onChange])

  useEffect(() => {
    if (!memory) return

    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') goPrev()
      if (e.key === 'ArrowRight') goNext()
    }

    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [memory, onClose, goPrev, goNext])

  if (!memory) return null

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[80] flex items-center justify-center bg-black/94 p-4 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        role="dialog"
        aria-modal="true"
        aria-label="Memory photo"
        onClick={onClose}
      >
        <motion.div
          className="relative w-full max-w-3xl overflow-hidden rounded-lg border border-gold/25 bg-bg-card shadow-2xl"
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.96, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          onTouchStart={(e) => {
            touchStartX.current = e.changedTouches[0]?.clientX ?? null
          }}
          onTouchEnd={(e) => {
            const start = touchStartX.current
            const end = e.changedTouches[0]?.clientX
            if (start == null || end == null) return
            const diff = end - start
            if (Math.abs(diff) > 50) {
              if (diff > 0) goPrev()
              else goNext()
            }
            touchStartX.current = null
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-gold/40 bg-bg-primary/90 text-gold"
            aria-label="Close"
          >
            <X size={20} />
          </button>

          <div className="max-h-[70vh] w-full overflow-hidden bg-bg-primary">
            <MemoryImage memory={memory} className="max-h-[70vh] w-full object-contain" />
          </div>

          {items.length > 1 && (
            <div className="pointer-events-none absolute inset-y-0 flex w-full items-center justify-between px-2">
              <button
                type="button"
                onClick={goPrev}
                className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-gold/40 bg-bg-primary/90 text-gold shadow-lg"
                aria-label="Previous"
              >
                <ChevronLeft size={24} />
              </button>
              <button
                type="button"
                onClick={goNext}
                className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-gold/40 bg-bg-primary/90 text-gold shadow-lg"
                aria-label="Next"
              >
                <ChevronRight size={24} />
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}