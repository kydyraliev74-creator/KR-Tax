import taxiEmblem from '../../assets/components/svg/taxi-emblem.svg'
import Icon from '../../assets/components/svg/Icons.jsx'
import { SECTIONS, cx } from './adminUtils.js'
import { Avatar } from './ui.jsx'
import styles from './admin.module.scss'

const GROUPS = [...new Set(SECTIONS.map((item) => item.group))]

// Боковое меню: логотип, разделы по группам (со счётчиками), карточка админа и «На сайт».
// На телефоне это выезжающая панель: open — показана ли она, onClose — спрятать.
function AdminSidebar({ section, counts, currentUser, open, onSelect, onClose, onExit }) {
  return (
    <>
      <div className={cx(styles.sidebarBackdrop, open && styles.sidebarBackdropOpen)} onClick={onClose} aria-hidden="true" />
      <aside className={cx(styles.sidebar, open && styles.sidebarOpen)} aria-label="Разделы админ-панели">
        <div className={styles.sidebarBrand}>
          <img src={taxiEmblem} alt="" />
          <span><strong>KR Taxi</strong><small>Админ-панель</small></span>
          <button type="button" className={styles.sidebarClose} onClick={onClose} aria-label="Закрыть меню">
            <Icon name="close" size={18} />
          </button>
        </div>

        <nav className={styles.sidebarNav}>
          {GROUPS.map((group) => (
            <div key={group} className={styles.sidebarGroup}>
              <p className={styles.sidebarGroupTitle}>{group}</p>
              {SECTIONS.filter((item) => item.group === group).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={cx(styles.sidebarItem, section === item.id && styles.sidebarItemActive)}
                  aria-current={section === item.id ? 'page' : undefined}
                  onClick={() => onSelect(item.id)}
                >
                  <span className={styles.sidebarIcon}><Icon name={item.icon} size={17} /></span>
                  <span className={styles.sidebarLabel}>{item.label}</span>
                  {counts[item.id] > 0 && <span className={styles.sidebarCount}>{counts[item.id]}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.sidebarAdmin}>
            <Avatar photo={currentUser.photo} name={currentUser.name} size="sm" />
            <span><strong>{currentUser.name || 'Администратор'}</strong><small>администратор</small></span>
          </div>
          <button type="button" className={styles.sidebarExit} onClick={onExit}>
            <Icon name="arrowLeft" size={16} />На сайт
          </button>
        </div>
      </aside>
    </>
  )
}

export default AdminSidebar
