import { ImageIcon } from 'lucide-react'
import { useImageLoad } from '../hooks/useImageLoad'

export default function MemoryImage({
  memory,
  className = '',
  placeholderTone = 'dark',
}) {
  const status = useImageLoad(memory.image)
  const label = memory.caption || memory.title || 'Memory'

  if (status === 'loaded') {
    return (
      <img
        src={memory.image}
        alt={label}
        className={`h-full w-full object-cover ${className}`}
        loading="lazy"
        decoding="async"
      />
    )
  }

  const placeholderBg =
    placeholderTone === 'paper'
      ? 'bg-gradient-to-br from-[#ebe6dc] to-[#d8d2c8]'
      : 'bg-gradient-to-br from-[#1a1a1a] via-bg-card to-[#0d0d0d]'

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center p-3 text-center ${placeholderBg} ${className}`}
      aria-label={`Photo placeholder for ${label}`}
    >
      <div
        className={`mb-2 flex h-10 w-10 items-center justify-center rounded-full border ${
          placeholderTone === 'paper'
            ? 'border-neutral-400/50 bg-white/60 text-neutral-600'
            : 'border-gold/30 bg-gold/10 text-gold'
        }`}
      >
        <ImageIcon size={22} strokeWidth={1.5} />
      </div>
      <p
        className={`text-[10px] font-medium ${
          placeholderTone === 'paper' ? 'text-neutral-600' : 'text-gold-light'
        }`}
      >
        Photo coming soon
      </p>
      <p
        className={`mt-1 max-w-[10rem] text-[9px] leading-snug ${
          placeholderTone === 'paper' ? 'text-neutral-500' : 'text-text-secondary'
        }`}
      >
        {memory.image.replace('/images/', '')}
      </p>
    </div>
  )
}