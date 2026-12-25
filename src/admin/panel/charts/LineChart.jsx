import { useId } from 'react'
import ChartGrid from './ChartGrid.jsx'
import { HEIGHT, PAD, WIDTH, makeScale, niceTicks } from './chartFrame.js'
import styles from '../admin.module.scss'

// Линейный график с точками и мягкой заливкой под линией. data — [{ label, value }].
function LineChart({ data, label, tone = 'brand' }) {
  const gradientId = useId()
  const ticks = niceTicks(Math.max(0, ...data.map((item) => item.value)))
  const scale = makeScale(ticks)
  const step = (WIDTH - PAD.left - PAD.right - 12) / Math.max(1, data.length - 1)
  const points = data.map((item, index) => ({ ...item, x: PAD.left + 6 + step * index, y: scale(item.value) }))
  const line = points.map((point) => `${point.x},${point.y}`).join(' ')
  const area = points.length
    ? `M${points[0].x},${scale(0)} L${line.replace(/ /g, ' L')} L${points[points.length - 1].x},${scale(0)} Z`
    : ''

  return (
    <svg className={styles.chart} data-tone={tone} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label}>
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" className={styles.chartAreaStart} />
          <stop offset="100%" className={styles.chartAreaEnd} />
        </linearGradient>
      </defs>
      <ChartGrid ticks={ticks} scale={scale} />
      <path d={area} fill={`url(#${gradientId})`} />
      <polyline className={styles.chartLine} points={line} />
      {points.map((point) => (
        <g key={point.label}>
          <circle className={styles.chartDot} cx={point.x} cy={point.y} r="3.4">
            <title>{`${point.label}: ${point.value}`}</title>
          </circle>
          <text className={styles.chartAxis} x={point.x} y={HEIGHT - 6} textAnchor="middle">{point.label}</text>
        </g>
      ))}
    </svg>
  )
}

export default LineChart
