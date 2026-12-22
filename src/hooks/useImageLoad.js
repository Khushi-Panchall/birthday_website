import { useEffect, useState } from 'react'

export function useImageLoad(src) {
  const [status, setStatus] = useState('idle')

  useEffect(() => {
    if (!src) {
      setStatus('error')
      return
    }

    setStatus('loading')
    const img = new Image()
    img.onload = () => setStatus('loaded')
    img.onerror = () => setStatus('error')
    img.src = src

    return () => {
      img.onload = null
      img.onerror = null
    }
  }, [src])

  return status
}