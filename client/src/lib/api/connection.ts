// Melacak permintaan API yang lambat, misalnya saat server free tier sedang bangun dari kondisi tidur.
import { useSyncExternalStore } from 'react'

const SLOW_AFTER_MS = 2500
const listeners = new Set<() => void>()
let slowCount = 0

function emit() {
  for (const l of listeners) l()
}

export function trackSlow<T>(promise: Promise<T>): Promise<T> {
  let counted = false
  const timer = setTimeout(() => {
    counted = true
    slowCount++
    emit()
  }, SLOW_AFTER_MS)
  return promise.finally(() => {
    clearTimeout(timer)
    if (counted) {
      slowCount--
      emit()
    }
  })
}

export function useHasSlowRequest() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => slowCount > 0,
  )
}
