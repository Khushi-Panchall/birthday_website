import confetti from 'canvas-confetti'

const goldColors = ['#D4AF37', '#F5D76E', '#FFFFFF', '#B8962E']

export function fireGoldConfetti(options = {}) {
  const defaults = {
    particleCount: 80,
    spread: 70,
    origin: { y: 0.6 },
    colors: goldColors,
    disableForReducedMotion: true,
  }
  confetti({ ...defaults, ...options })
}

export function fireGoldBurst() {
  fireGoldConfetti({ particleCount: 120, spread: 100, startVelocity: 45 })
  setTimeout(() => {
    fireGoldConfetti({
      particleCount: 60,
      spread: 120,
      origin: { x: 0.2, y: 0.5 },
    })
    fireGoldConfetti({
      particleCount: 60,
      spread: 120,
      origin: { x: 0.8, y: 0.5 },
    })
  }, 200)
}