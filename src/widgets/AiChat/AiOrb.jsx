import { useId } from 'react'
import styles from './AiChat.module.scss'

// Лицо ИИ-помощницы — простой цветок: три ряда лепестков и круглая серединка.
// state: 'idle' | 'thinking' | 'speaking' — меняет скорость вращения лепестков.

const OUTER = 'M0 -7 C -14 -17 -15 -37 0 -47 C 15 -37 14 -17 0 -7 Z'
const MIDDLE = 'M0 -5 C -10 -13 -11 -28 0 -35 C 11 -28 10 -13 0 -5 Z'
const INNER = 'M0 -3 C -6 -8 -7 -17 0 -22 C 7 -17 6 -8 0 -3 Z'
const ring = (count, offset = 0) => Array.from({ length: count }, (_, index) => offset + (360 / count) * index)

function AiOrb({ size = 40, state = 'idle' }) {
  const id = useId().replace(/:/g, '')
  const g = (name) => `${name}-${id}`

  return (
    <span className={styles.orb} data-state={state} style={{ '--orb': `${size}px` }} aria-hidden="true">
      <svg className={styles.flower} viewBox="-50 -50 100 100">
        <defs>
          <linearGradient id={g('outer')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#0f6b55" />
            <stop offset="100%" stopColor="#5fe0b8" />
          </linearGradient>
          <linearGradient id={g('middle')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#f29d00" />
            <stop offset="100%" stopColor="#ffd56b" />
          </linearGradient>
          <linearGradient id={g('inner')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#ff9b7a" />
            <stop offset="100%" stopColor="#fff1e8" />
          </linearGradient>
        </defs>

        <g className={styles.flowerOuter}>
          {ring(8).map((angle) => (
            <path key={angle} d={OUTER} transform={`rotate(${angle})`} fill={`url(#${g('outer')})`} />
          ))}
        </g>
        <g className={styles.flowerMiddle}>
          {ring(8, 22.5).map((angle) => (
            <path key={angle} d={MIDDLE} transform={`rotate(${angle})`} fill={`url(#${g('middle')})`} />
          ))}
        </g>
        <g className={styles.flowerInner}>
          {ring(6, 15).map((angle) => (
            <path key={angle} d={INNER} transform={`rotate(${angle})`} fill={`url(#${g('inner')})`} />
          ))}
        </g>
        <circle className={styles.flowerCore} r="9" fill="#ffb400" />
      </svg>
    </span>
  )
}

export default AiOrb
