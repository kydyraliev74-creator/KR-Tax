import Icon from '../../assets/components/svg/Icons.jsx'
import styles from './admin.module.scss'

// Верхняя строка: кнопка меню (телефон), «Админ / Раздел», поиск по разделу и значок «онлайн».
// search = null — в этом разделе поиска нет.
function AdminTopbar({ sectionLabel, search, searchPlaceholder, onSearch, onOpenMenu }) {
  return (
    <div className={styles.topbar}>
      <button type="button" className={styles.menuButton} onClick={onOpenMenu} aria-label="Открыть меню">
        <Icon name="menu" size={20} />
      </button>
      <p className={styles.breadcrumb}>
        <span>Админ</span>
        <span aria-hidden="true">/</span>
        <b>{sectionLabel}</b>
      </p>
      <div className={styles.topbarRight}>
        {search !== null && (
          <label className={styles.topSearch}>
            <Icon name="search" size={16} />
            <input
              type="search"
              value={search}
              onChange={(event) => onSearch(event.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
            />
          </label>
        )}
        <span className={styles.live} title="Данные Firebase обновляются в реальном времени">
          <i />онлайн
        </span>
      </div>
    </div>
  )
}

export default AdminTopbar
