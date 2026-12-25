// Общая «рамка» графиков: размеры SVG, отступы под подписи и «красивая» шкала (0, 5, 10, 15…).

export const WIDTH = 320
export const HEIGHT = 180
export const PAD = { top: 10, right: 6, bottom: 24, left: 30 }

// Верх шкалы и деления: для max = 7 → [0, 2, 4, 6, 8].
export function niceTicks(max, count = 4) {
  if (max <= 0) return [0, 1, 2, 3, 4].slice(0, count + 1)
  const raw = max / count
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map((factor) => factor * power).find((value) => value >= raw)
  const niceStep = Math.max(1, step)
  return Array.from({ length: count + 1 }, (_, index) => index * niceStep)
}

// Пересчёт значения в координату Y внутри графика.
export function makeScale(ticks) {
  const top = ticks[ticks.length - 1] || 1
  const innerHeight = HEIGHT - PAD.top - PAD.bottom
  return (value) => PAD.top + innerHeight - (value / top) * innerHeight
}
