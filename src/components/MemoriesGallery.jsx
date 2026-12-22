import { motion } from 'framer-motion'
import { useState } from 'react'
import {
  memories,
  memoriesSection,
  polaroidLayouts,
} from '../data/memoriesData'
import PhotoLightbox from './PhotoLightbox'
import JourneyContinue from './JourneyContinue'
import PolaroidCard from './PolaroidCard'

export default function MemoriesGallery() {
  const [lightboxIndex, setLightboxIndex] = useState(null)

  return (
    <section
      id="memories"
      className="section-padding relative bg-bg-primary pb-28 md:pb-32"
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
          className="relative mx-auto max-w-5xl overflow-visible rounded-sm bg-[#f3f0e7] p-5 pb-10 shadow-[inset_0_2px_12px_rgba(0,0,0,0.05),0_20px_50px_rgba(0,0,0,0.35)] ring-1 ring-gold/20 md:p-10 md:pb-14 lg:p-12 lg:pb-16"
          initial={{ opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <motion.div
            className="memories-collage relative mx-auto grid grid-cols-2 gap-x-3 gap-y-8 py-3 sm:gap-x-5 sm:gap-y-10 md:block md:min-h-[min(72vw,720px)] md:py-4 lg:min-h-[720px]"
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
            className="pointer-events-none absolute bottom-5 right-6 z-[1] hidden text-xl text-[#8a8478] md:block"
            style={{ fontFamily: "'Caveat', cursive" }}
          >
            Dhruv · 2026
          </p>
        </motion.div>

        <JourneyContinue sectionId="memories" />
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