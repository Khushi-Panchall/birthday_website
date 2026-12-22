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
 * Scrapbook collage positions (desktop). Balanced fan — kept inside the cream board.
 * aspect: portrait (4/5) | landscape (5/4) | portrait-lg (taller centerpieces)
 */
export const polaroidLayouts = [
  {
    rotate: 7,
    aspect: 'portrait',
    zIndex: 4,
    className:
      'w-full max-w-[168px] justify-self-center sm:max-w-[190px] md:absolute md:left-[2%] md:top-[10%] md:w-[19%] md:max-w-[200px]',
  },
  {
    rotate: -6,
    aspect: 'landscape',
    zIndex: 6,
    className:
      'w-full max-w-[188px] justify-self-center sm:max-w-[210px] md:absolute md:left-[4%] md:bottom-[14%] md:w-[23%] md:max-w-[228px]',
  },
  {
    rotate: 3,
    aspect: 'landscape',
    zIndex: 2,
    className:
      'col-span-2 mx-auto w-full max-w-[220px] sm:max-w-[240px] md:absolute md:bottom-[20%] md:left-[27%] md:col-span-1 md:mx-0 md:w-[21%] md:max-w-[215px]',
  },
  {
    rotate: -5,
    aspect: 'portrait',
    zIndex: 5,
    className:
      'w-full max-w-[160px] justify-self-center sm:max-w-[182px] md:absolute md:left-[31%] md:top-[12%] md:w-[18%] md:max-w-[188px]',
  },
  {
    rotate: -8,
    aspect: 'portrait-lg',
    zIndex: 7,
    className:
      'w-full max-w-[180px] justify-self-center sm:max-w-[205px] md:absolute md:right-[15%] md:top-[8%] md:w-[22%] md:max-w-[220px]',
  },
  {
    rotate: 6,
    aspect: 'portrait',
    zIndex: 8,
    className:
      'w-full max-w-[168px] justify-self-center sm:max-w-[190px] md:absolute md:right-[3%] md:bottom-[12%] md:w-[19%] md:max-w-[200px]',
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