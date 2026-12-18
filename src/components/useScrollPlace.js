import { useCallback, useRef } from 'react'

// How far the visitor is through a pinned section, in stories. It eases towards
// the real scroll position so a mouse wheel doesn't make the picture jump.
export function useScrollPlace(section, length, end) {
  const state = useRef({ place: null, before: 0 })
  return useCallback(() => {
    const far = -section.current.getBoundingClientRect().top / window.innerHeight / length
    // Lenis already smooths the scroll value, so track it directly — no second lerp.
    return Math.min(end, Math.max(0, far))
  }, [section, length, end])
}
