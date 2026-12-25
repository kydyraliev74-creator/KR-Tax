import styles from '../../widgets/SwipeTabs/SwipeTabs.module.scss'

// Анимация «выезда» содержимого при смене раздела (кнопкой меню или свайпом).
// direction: 1 — выезжает справа, -1 — слева, 0 — плавное появление.
function SwipeSlides({ activeTab, direction, contentRef, children }) {
  const slideClass = [styles.slide, direction > 0 && styles.fromRight, direction < 0 && styles.fromLeft].filter(Boolean).join(' ')
  return (
    <div ref={contentRef}>
      <div key={activeTab} className={slideClass}>
        {children}
      </div>
    </div>
  )
}

export default SwipeSlides
