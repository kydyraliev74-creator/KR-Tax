import Icon from '../../assets/components/svg/Icons.jsx'
import styles from './Header.module.scss'
import { t } from '../../shared/i18n/i18n.js'

// Кнопка «солнце / луна». Новая тема «разливается» кругом из точки нажатия.
function ThemeToggle({ theme, onToggle }) {
  const dark = theme === 'dark'
  const label = dark ? t('Включить светлую тему') : t('Включить тёмную тему')
  return (
    <button
      type="button"
      className={styles.iconButton}
      onClick={(event) => {
        const box = event.currentTarget.getBoundingClientRect()
        onToggle({ x: box.left + box.width / 2, y: box.top + box.height / 2 })
      }}
      aria-label={label}
      title={label}
    >
      <span className={styles.themeIcon} data-dark={dark}>
        <Icon name="sun" size={19} />
        <Icon name="moon" size={18} />
      </span>
    </button>
  )
}

export default ThemeToggle
