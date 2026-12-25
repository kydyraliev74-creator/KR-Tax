import { formatUserId } from '../../../utils.js'
import { BAN_OPTIONS } from '../../bans.js'
import { LOG_ACTIONS, LOG_LIMIT, formatDateTime } from '../adminUtils.js'
import { Badge, Card, EmptyRow, Row } from '../ui.jsx'
import styles from '../admin.module.scss'

const LOG_TONE = { ban: 'red', unban: 'blue', view_as: 'yellow' }

// Раздел «Журнал»: кто кого заблокировал, разблокировал или открыл как пользователя.
function LogSection({ adminLog, logError, usersById }) {
  return (
    <Card
      title="Журнал действий администраторов"
      count={adminLog.length}
      subtitle={`Блокировки, разблокировки и просмотры чужих аккаунтов. Последние ${LOG_LIMIT} записей, удалить запись нельзя.`}
    >
      {logError && <p className={styles.error} role="alert">{logError}</p>}
      {adminLog.length ? adminLog.map((entry) => {
        const admin = usersById.get(entry.adminUid)
        const target = usersById.get(entry.targetUid)
        const duration = BAN_OPTIONS.find((option) => option.value === entry.duration)
        return (
          <Row
            key={entry.id}
            title={(
              <>
                <Badge tone={LOG_TONE[entry.action]}>{LOG_ACTIONS[entry.action] || entry.action}</Badge>
                {target ? `${target.name || 'Без имени'} · ID ${formatUserId(target.userNumber)}` : 'Профиль удалён'}
              </>
            )}
          >
            <small>
              {formatDateTime(entry.at)} · администратор: {admin?.name || entry.adminUid}
              {duration ? ` · срок: ${duration.label}` : ''}
            </small>
            {entry.reason && <small>Причина: {entry.reason}</small>}
          </Row>
        )
      }) : <EmptyRow>Записей пока нет.</EmptyRow>}
    </Card>
  )
}

export default LogSection
