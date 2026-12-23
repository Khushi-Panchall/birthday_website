/** Sequential journey — 6 nav steps; step 6 includes gift-message + final-surprise. */

export const journeySteps = [
  { step: 0, navId: 'home', sections: ['home'], progressShort: 'HOME' },
  { step: 1, navId: 'surprise', sections: ['surprise'], progressShort: 'SURPRISE' },
  { step: 2, navId: 'wishes', sections: ['wishes'], progressShort: 'WISHES' },
  { step: 3, navId: 'memories', sections: ['memories'], progressShort: 'MEMORIES' },
  { step: 4, navId: 'cake', sections: ['cake'], progressShort: 'CAKE' },
  {
    step: 5,
    navId: 'final-surprise',
    sections: ['gift-message', 'final-surprise'],
    progressShort: 'FINAL SURPRISE',
  },
]

export const orderedSections = journeySteps.flatMap((s) => s.sections)

export const JOURNEY_LAST_STEP = journeySteps.length - 1

export function sectionToStep(sectionId) {
  for (const item of journeySteps) {
    if (item.sections.includes(sectionId)) return item.step
    if (item.navId === sectionId) return item.step
  }
  return 0
}

export function navIdToPrimarySection(navId) {
  const found = journeySteps.find((s) => s.navId === navId)
  return found?.sections[0] ?? 'home'
}

export function stepToNavId(step) {
  return journeySteps[step]?.navId ?? 'home'
}

export function nextSectionAfter(sectionId) {
  const i = orderedSections.indexOf(sectionId)
  return i >= 0 && i < orderedSections.length - 1 ? orderedSections[i + 1] : null
}

export function lastSectionForStep(step) {
  const sections = journeySteps[step]?.sections
  return sections?.[sections.length - 1] ?? 'home'
}

/** Scroll limit before the user taps "One More Thing" on the gift section. */
export function lastAccessibleSection(step, finalSurpriseRevealed) {
  if (step === 5 && !finalSurpriseRevealed) return 'gift-message'
  return lastSectionForStep(step)
}