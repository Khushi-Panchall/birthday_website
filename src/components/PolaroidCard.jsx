import { motion } from 'framer-motion'
import MemoryImage from './MemoryImage'

const ASPECT_CLASS = {
  portrait: 'aspect-[4/5]',
  'portrait-lg': 'aspect-[4/5]',
  landscape: 'aspect-[5/4]',
}

export default function PolaroidCard({ memory, layout, index, onOpen }) {
  const rotate = layout?.rotate ?? 0
  const aspect = ASPECT_CLASS[layout?.aspect] ?? ASPECT_CLASS.portrait
  const zStyle = layout?.zIndex ? { zIndex: layout.zIndex } : undefined

  return (
    <motion.button
      type="button"
      onClick={() => onOpen(index)}
      className={`group mx-auto block w-full max-w-full shrink-0 cursor-pointer text-left transition-shadow hover:!z-[30] md:mx-0 md:w-auto ${layout?.className ?? ''}`}
      style={{ rotate: `${rotate}deg`, ...zStyle }}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.98 }}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.07, duration: 0.5 }}
    >
      <div className="relative rounded-sm bg-[#faf8f4] p-2.5 shadow-[0_14px_32px_rgba(0,0,0,0.2),0_3px_8px_rgba(0,0,0,0.1)] ring-1 ring-black/[0.06] transition-shadow group-hover:shadow-[0_20px_40px_rgba(0,0,0,0.26)] md:p-3">
        <span
          className="pointer-events-none absolute -top-2.5 left-1/2 z-10 h-5 w-[3.25rem] -translate-x-1/2 -rotate-1 rounded-[1px] bg-[#e8dcc4]/90 opacity-90 shadow-[0_1px_2px_rgba(0,0,0,0.12)] md:w-14"
          aria-hidden
        />

        <div className={`${aspect} overflow-hidden bg-[#e8e4dc] shadow-inner`}>
          <MemoryImage
            memory={memory}
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
            placeholderTone="paper"
          />
        </div>
      </div>
    </motion.button>
  )
}