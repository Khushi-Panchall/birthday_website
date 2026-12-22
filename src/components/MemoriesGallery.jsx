import { motion } from 'framer-motion'
import { useState } from 'react'
import {
  memories,
  memoriesSection,
  polaroidLayouts,
} from '../data/memoriesData'
import PhotoLightbox from './PhotoLightbox'
import PolaroidCard from './PolaroidCard'

export default function MemoriesGallery() {
  const [lightboxIndex, setLightboxIndex] = useState(null)

  return (
    <section
      id="memories"
      className="section-padding relative bg-bg-primary"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.06),transparent_65%)]" />

      <div className="relative z-10 mx-auto max-w-6xl">
        <motion.div
          className="mb-10 text-center md:mb-14"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="font-display text-3xl md:text-5xl">
            <span className="text-gold-gradient">{memoriesSection.title}</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm text-text-secondary md:text-base">
            {memoriesSection.subtitle}
          </p>
        </motion.div>

        <motion.div
          className="relative mx-auto max-w-5xl rounded-sm bg-[#f3f0e7] p-5 shadow-[inset_0_2px_12px_rgba(0,0,0,0.05),0_20px_50px_rgba(0,0,0,0.35)] ring-1 ring-gold/20 md:p-8 lg:p-10"
          initial={{ opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <motion.div
            className="relative mx-auto grid min-h-0 grid-cols-2 gap-x-3 gap-y-6 py-2 sm:gap-x-4 md:block md:min-h-[600px] md:py-2 lg:min-h-[640px]"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
          >
            {memories.map((memory, index) => (
              <PolaroidCard
                key={memory.id}
                memory={memory}
                layout={polaroidLayouts[index] ?? polaroidLayouts[0]}
                index={index}
                onOpen={setLightboxIndex}
              />
            ))}
          </motion.div>

          <p
            className="pointer-events-none absolute bottom-4 right-6 hidden text-xl text-[#8a8478] md:block"
            style={{ fontFamily: "'Caveat', cursive" }}
          >
            Dhruv · 2026
          </p>
        </motion.div>
      </div>

      {lightboxIndex !== null && (
        <PhotoLightbox
          items={memories}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChange={setLightboxIndex}
        />
      )}
    </section>
  )
}