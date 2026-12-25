import ChartGrid from './ChartGrid.jsx'
import { HEIGHT, PAD, WIDTH, makeScale, niceTicks } from './chartFrame.js'
import styles from '../admin.module.scss'

// Столбчатый график. data — [{ label, value }], labelEvery — подписывать каждый N-й столбик.
function BarChart({ data, label, labelEvery = 1, unit = '' }) {
  const ticks = niceTicks(Math.max(0, ...data.map((item) => item.value)))
  const scale = makeScale(ticks)
  const slot = (WIDTH - PAD.left - PAD.right) / Math.max(1, data.length)
  const barWidth = Math.min(22, slot * 0.58)
  const baseline = scale(0)

  return (
    <svg className={styles.chart} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label}>
      <ChartGrid ticks={ticks} scale={scale} />
      {data.map((item, index) => {
        const x = PAD.left + slot * index + (slot - barWidth) / 2
        const y = scale(item.value)
        return (
          <g key={item.label}>
            <rect
              className={styles.chartBar}
              x={x}
              y={Math.min(y, baseline - 2)}
              width={barWidth}
              height={Math.max(2, baseline - y)}
              rx={Math.min(5, barWidth / 3)}
              style={{ '--i': index }}
            >
              <title>{`${item.label}: ${item.value}${unit}`}</title>
            </rect>
            {index % labelEvery === 0 && (
              <text className={styles.chartAxis} x={x + barWidth / 2} y={HEIGHT - 6} textAnchor="middle">{item.label}</text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

export default BarChart
