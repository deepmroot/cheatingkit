import { useMemo, useRef, useState } from 'react'
import { drawEngagement, ENGAGEMENT_CARDS, PERIODS } from './engagementScene.js'
import SceneCards, { beatAt } from './SceneCards.jsx'
import { useCanvasLoop } from './useCanvasLoop.js'

export default function EngagementScene({ scene }) {
  const ref = useRef(null)
  const [beat, setBeat] = useState(0)
  const card = ENGAGEMENT_CARDS[scene]
  const draw = useMemo(() => {
    let start = null
    return (ctx, w, h, seconds) => {
      start ??= seconds
      const t = seconds - start
      drawEngagement(ctx, w, h, scene, t)
      const b = beatAt(t % PERIODS[scene], 0.45, 0.72)
      setBeat((prev) => (prev === b ? prev : b))
    }
  }, [scene])
  useCanvasLoop(ref, draw, { scale: 1 / 3, fps: 24 })
  return (
    <div className="eng-scene">
      <canvas className="eng-canvas" ref={ref} aria-hidden="true" />
      {card && <SceneCards cards={[card]} beat={beat} />}
    </div>
  )
}
