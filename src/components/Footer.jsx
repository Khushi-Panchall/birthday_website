import { siteConfig } from '../data/birthdayData'

export default function Footer() {
  return (
    <footer className="border-t border-gold/10 bg-bg-secondary py-8 text-center">
      <p className="font-display text-sm tracking-[0.2em] text-gold/80">
        {siteConfig.projectName}
      </p>
      <p className="mt-2 text-xs text-text-secondary">
        Made with care for {siteConfig.birthdayPerson} · {siteConfig.birthdayDateLabel}
      </p>
    </footer>
  )
}