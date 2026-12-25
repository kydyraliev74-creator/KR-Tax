import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import Icon from '../../assets/components/svg/Icons.jsx'
import { t } from '../i18n/i18n.js'

// Модальное окно: затемнённый размытый фон, заголовок с подписью и кнопка «×».
// Клик по фону и клавиша Esc закрывают окно (если onClose передан и closeDisabled = false).
function Modal({ id, eyebrow, title, className = '', onClose, closeDisabled = false, children }) {
  const titleId = `${id}-title`

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape' && !closeDisabled) onClose?.()
    }
    document.addEventListener('keydown', onKey)
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose, closeDisabled])

  return createPortal(
    <div className="modal-backdrop" onMouseDown={closeDisabled ? undefined : onClose}>
      <section
        className={`modal ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h2 id={titleId}>{title}</h2>
          </div>
          <button type="button" className="close-button" onClick={onClose} disabled={closeDisabled} aria-label={t('Закрыть')}>
            <Icon name="close" size={18} />
          </button>
        </div>
        {children}
      </section>
    </div>,
    document.body,
  )
}

export default Modal
