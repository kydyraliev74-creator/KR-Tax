import { formatUserId } from '../../utils.js'
import styles from './ProfileId.module.scss'
import { t } from '../../shared/i18n/i18n.js'

// Карточка с 7-значным ID пользователя (выдаётся автоматически и не меняется).
function ProfileIdCard({ userNumber }) {
  return (
    <div className={styles.idCard}>
      <span className={styles.label}>{t('ID пользователя')}<small>{t('Выдаётся автоматически и не меняется')}</small></span>
      <strong className={styles.value}>{formatUserId(userNumber)}</strong>
    </div>
  )
}

export default ProfileIdCard
