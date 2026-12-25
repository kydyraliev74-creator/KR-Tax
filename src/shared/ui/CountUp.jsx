import { useEffect, useRef, useState } from 'react'
import { getLocale } from '../i18n/i18n.js'

// Число, которое плавно «досчитывает» до значения value, когда появляется на экране.
function CountUp({ value, duration = 1200 }) {
  const [shown, setShown] = useState(0)
  const ref = useRef(null)
  const fromRef = useRef(0)

  useEffect(() => {
    const node = ref.current
    if (!node) return undefined
    let frame = 0
    const run = () => {
      const from = fromRef.current
      const started = performance.now()
      const step = (now) => {
        const t = Math.min(1, (now - started) / duration)
        const eased = 1 - (1 - t) ** 4
        const current = Math.round(from + (value - from) * eased)
        setShown(current)
        fromRef.current = current
        if (t < 1) frame = requestAnimationFrame(step)
      }
      frame = requestAnimationFrame(step)
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        run()
        observer.disconnect()
      }
    })
    observer.observe(node)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [value, duration])

  return <span ref={ref}>{shown.toLocaleString(getLocale())}</span>
}

export default CountUp
