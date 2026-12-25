import { useMemo, useState } from 'react'
import { formatUserId } from '../../../utils.js'
import { BAN_OPTIONS, describeBan, getActiveBan } from '../../bans.js'
import { ROLE_LABELS, downloadCsv, formatDateTime, includesText } from '../adminUtils.js'
import { Avatar, Badge, Card, EmptyRow, Row, Segmented, Toolbar } from '../ui.jsx'
import styles from '../admin.module.scss'

const ROLE_TONE = { client: 'green', driver: 'blue', admin: 'yellow' }

const CSV_COLUMNS = [
  { label: 'ID', value: (user) => formatUserId(user.userNumber) },
  { label: 'Имя', value: (user) => user.name },
  { label: 'Роль', value: (user) => ROLE_LABELS[user.role] || user.role },
  { label: 'Телефон', value: (user) => user.phone },
  { label: 'Email', value: (user) => user.email },
  { label: 'Способ входа', value: (user) => user.authProvider },
  { label: 'Регистрация', value: (user) => formatDateTime(user.registeredAt) },
]

// Раздел «Пользователи»: фильтр по роли, бан, смена роли, вход от имени, удаление.
function UsersSection({ users, ads, trips, today, search, summary, currentUser, actions }) {
  const [role, setRole] = useState('all')

  const filteredUsers = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return users
      .filter((user) => role === 'all' || (role === 'banned' ? getActiveBan(user) : user.role === role))
      .filter((user) => includesText([user.name, user.phone, user.email, formatUserId(user.userNumber)], needle))
      .sort((a, b) => (a.userNumber || Infinity) - (b.userNumber || Infinity))
  }, [role, search, users])

  return (
    <Card title="Все пользователи" count={filteredUsers.length}>
      <Toolbar onExport={() => downloadCsv(`krtaxi-users-${today}.csv`, CSV_COLUMNS, filteredUsers)}>
        <Segmented
          label="Фильтр по роли"
          value={role}
          onChange={setRole}
          options={[
            { value: 'all', label: 'Все', count: summary.users },
            { value: 'client', label: 'Клиенты', count: summary.clients },
            { value: 'driver', label: 'Водители', count: summary.drivers },
            { value: 'admin', label: 'Админы', count: summary.admins },
            { value: 'banned', label: 'Заблокированные', count: summary.banned },
          ]}
        />
      </Toolbar>
      {filteredUsers.length ? filteredUsers.map((user) => {
        const isSelf = user.id === currentUser.id
        const protectedUser = isSelf || user.role === 'admin'
        const ban = getActiveBan(user)
        const userAds = ads.filter((ad) => ad.ownerUid === user.id)
        const tripsCount = trips.filter((trip) => trip.clientUid === user.id).length
        const busy = actions.busyId === user.id
        return (
          <Row
            key={user.id}
            media={<Avatar photo={user.photo} name={user.name} />}
            title={(
              <>
                {user.name || 'Без имени'}
                <Badge tone={ROLE_TONE[user.role]}>{ROLE_LABELS[user.role] || user.role}</Badge>
                {isSelf && <Badge tone="muted">это вы</Badge>}
                {ban && <Badge tone="red">{ban.permanent ? 'заблокирован навсегда' : 'заблокирован'}</Badge>}
              </>
            )}
            actions={(
              <>
                {!protectedUser && (
                  <button type="button" className={styles.ghostButton} disabled={busy} onClick={() => actions.viewAs(user)}>
                    Открыть как пользователь
                  </button>
                )}
                {!protectedUser && (ban ? (
                  <button type="button" className={styles.ghostButton} disabled={busy} onClick={() => actions.unbanUser(user)}>Разблокировать</button>
                ) : (
                  <select
                    className={styles.select}
                    value=""
                    disabled={busy}
                    onChange={(event) => actions.banUser(user, event.target.value)}
                    aria-label={`Заблокировать ${user.name}`}
                  >
                    <option value="" disabled>Заблокировать…</option>
                    {BAN_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                ))}
                {!protectedUser && userAds.length > 0 && (
                  <button type="button" className={styles.dangerButton} disabled={busy} onClick={() => actions.deleteUserAds(user, userAds)}>
                    Удалить объявления ({userAds.length})
                  </button>
                )}
                <select
                  className={styles.select}
                  value={user.role}
                  disabled={isSelf || busy}
                  onChange={(event) => actions.changeRole(user, event.target.value)}
                  aria-label={`Роль пользователя ${user.name}`}
                >
                  {Object.entries(ROLE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                <button
                  type="button"
                  className={styles.dangerButton}
                  disabled={isSelf || busy || Boolean(ban)}
                  title={ban ? 'Сначала снимите блокировку: удаление профиля стёрло бы и бан' : undefined}
                  onClick={() => actions.deleteUser(user)}
                >
                  Удалить
                </button>
              </>
            )}
          >
            <small>ID {formatUserId(user.userNumber)} · {user.phone ? <a href={`tel:${user.phone}`}>{user.phone}</a> : 'без телефона'}{user.email ? ` · ${user.email}` : ''}</small>
            <small>Регистрация: {formatDateTime(user.registeredAt)} · {user.role === 'driver' ? `объявлений: ${userAds.length}` : `запросов: ${tripsCount}`}</small>
            {ban && <small>{describeBan(ban)}</small>}
          </Row>
        )
      }) : <EmptyRow>Пользователи не найдены.</EmptyRow>}
    </Card>
  )
}

export default UsersSection
