/**
 * POLAROID MEMORIES — HOW TO USE
 * ------------------------------
 * 1. Add your photos to: public/memories/
 * 2. Optional `caption` is used only for image alt text (not shown on the page).
 * 3. Tweak `polaroidLayouts` position/rotate/zIndex/aspect to adjust the collage.
 */

export const memoriesSection = {
  title: 'A YEAR FULL OF MEMORIES',
  subtitle: 'Some moments become memories that stay forever.',
}

/**
 * Scrapbook collage positions (desktop). Inspired by a balanced left–center–right fan.
 * aspect: portrait (4/5) | landscape (5/4) | portrait-lg (taller centerpieces)
 */
export const polaroidLayouts = [
  {
    rotate: 7,
    aspect: 'portrait',
    zIndex: 4,
    className:
      'md:absolute md:left-[2%] md:top-[5%] w-[46%] max-w-[200px] md:w-[23%] md:max-w-none',
  },
  {
    rotate: -6,
    aspect: 'landscape',
    zIndex: 6,
    className:
      'md:absolute md:left-[4%] md:bottom-[6%] w-[52%] max-w-[240px] md:w-[28%] md:max-w-none',
  },
  {
    rotate: 3,
    aspect: 'landscape',
    zIndex: 2,
    className:
      'md:absolute md:left-[30%] md:top-[44%] w-[48%] max-w-[220px] md:w-[26%] md:max-w-none',
  },
  {
    rotate: -5,
    aspect: 'portrait',
    zIndex: 5,
    className:
      'md:absolute md:left-[34%] md:top-[6%] w-[44%] max-w-[190px] md:w-[21%] md:max-w-none',
  },
  {
    rotate: -8,
    aspect: 'portrait-lg',
    zIndex: 7,
    className:
      'md:absolute md:right-[16%] md:top-[8%] w-[50%] max-w-[240px] md:w-[27%] md:max-w-none',
  },
  {
    rotate: 6,
    aspect: 'portrait',
    zIndex: 8,
    className:
      'md:absolute md:right-[2%] md:bottom-[5%] w-[46%] max-w-[200px] md:w-[23%] md:max-w-none',
  },
]

export const memories = [
  {
    id: 1,
    image: '/memories/photo1.jpg',
    caption: 'A Beautiful Memory',
  },
  {
    id: 2,
    image: '/memories/photo2.jpg',
    caption: 'Dwarka Diaries',
  },
  {
    id: 3,
    image: '/memories/photo3.jpg',
    caption: 'Good Times',
  },
  {
    id: 4,
    image: '/memories/photo4.jpg',
    caption: 'Unforgettable Moments',
  },
  {
    id: 5,
    image: '/memories/photo5.jpg',
    caption: 'Special Memories',
  },
  {
    id: 6,
    image: '/memories/photo6.jpg',
    caption: '2026 Highlights',
  },
]