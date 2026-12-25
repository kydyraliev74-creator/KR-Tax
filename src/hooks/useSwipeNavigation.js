import { useRef } from 'react'

const MIN_DISTANCE = 70 // px по горизонтали, чтобы засчитать свайп
const MAX_DURATION = 700 // мс
const FOLLOW_RATIO = 0.35 // насколько контент «тянется» за пальцем

// Не перехватываем свайп у полей ввода и у блоков с собственной горизонтальной прокруткой.
function shouldIgnore(target, root) {
  if (target.closest('input, textarea, select, [data-no-swipe]')) return true
  // Пока открыта клавиатура (фокус в поле), страница не должна ездить вбок за пальцем.
  if (document.activeElement?.matches('input, textarea, select')) return true
  for (let node = target; node && node !== root; node = node.parentElement) {
    const { overflowX } = getComputedStyle(node)
    if ((overflowX === 'auto' || overflowX === 'scroll') && node.scrollWidth > node.clientWidth + 2) return true
  }
  return false
}

// Свайп влево — следующий раздел, вправо — предыдущий.
// Возвращает обработчики для touch-событий и ref на элемент, который двигается за пальцем.
export function useSwipeNavigation({ onNext, onPrev, enabled = true }) {
  const contentRef = useRef(null)
  const touch = useRef(null)

  function setOffset(value, animate) {
    const element = contentRef.current
    if (!element) return
    element.style.transition = animate ? 'transform 0.2s ease' : 'none'
    element.style.transform = value ? `translateX(${value}px)` : ''
  }

  function onTouchStart(event) {
    if (!enabled || event.touches.length !== 1 || shouldIgnore(event.target, event.currentTarget)) {
      touch.current = null
      return
    }
    const { clientX, clientY } = event.touches[0]
    touch.current = { x: clientX, y: clientY, time: Date.now(), horizontal: null }
  }

  function onTouchMove(event) {
    const start = touch.current
    if (!start || event.touches.length !== 1) return
    const dx = event.touches[0].clientX - start.x
    const dy = event.touches[0].clientY - start.y
    // Направление определяем по первым 10 px: вертикально — обычная прокрутка страницы.
    if (start.horizontal === null && Math.hypot(dx, dy) > 10) start.horizontal = Math.abs(dx) > Math.abs(dy) * 1.3
    if (start.horizontal) setOffset(dx * FOLLOW_RATIO, false)
  }

  function onTouchEnd(event) {
    const start = touch.current
    touch.current = null
    setOffset(0, true)
    if (!start?.horizontal) return
    const point = event.changedTouches[0]
    const dx = point.clientX - start.x
    const dy = point.clientY - start.y
    if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.3 || Date.now() - start.time > MAX_DURATION) return
    if (dx < 0) onNext()
    else onPrev()
  }

  return {
    contentRef,
    handlers: { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel: onTouchEnd },
  }
}
