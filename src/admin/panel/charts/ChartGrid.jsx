import { PAD, WIDTH } from './chartFrame.js'
import styles from '../admin.module.scss'

// Горизонтальные линии сетки с числами слева.
function ChartGrid({ ticks, scale }) {
  return (
    <g>
      {ticks.map((tick) => (
        <g key={tick}>
          <line className={styles.chartGridLine} x1={PAD.left} x2={WIDTH - PAD.right} y1={scale(tick)} y2={scale(tick)} />
          <text className={styles.chartAxis} x={PAD.left - 6} y={scale(tick) + 3.5} textAnchor="end">{tick}</text>
        </g>
      ))}
    </g>
  )
}

export default ChartGrid
