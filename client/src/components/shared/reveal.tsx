import * as React from 'react'
import { revealProps, useReveal } from '@/hooks/use-reveal'

type RevealProps<T extends React.ElementType> = {
  as?: T
  /** Jeda sebelum animasi mulai (ms), untuk efek berurutan */
  delay?: number
} & Omit<React.ComponentPropsWithoutRef<T>, 'as'>

/** Membungkus konten agar fade-up pelan saat pertama kali masuk layar. */
export function Reveal<T extends React.ElementType = 'div'>({ as, delay = 0, style, ...props }: RevealProps<T>) {
  const Tag = (as ?? 'div') as React.ElementType
  const [ref, shown] = useReveal<HTMLElement>()
  const reveal = revealProps(shown, delay)
  return <Tag ref={ref} {...props} data-reveal={reveal['data-reveal']} style={{ ...reveal.style, ...style }} />
}
