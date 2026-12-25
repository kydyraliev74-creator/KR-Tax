import { useMemo, useState } from 'react'
import { deleteRideRequest } from '../../../home/requests/requestActions.js'
import { formatDateTime, includesText } from '../adminUtils.js'
import { Badge, Card, EmptyRow, Row } from '../ui.jsx'
import styles from '../admin.module.scss'

// Раздел «Ищут машину»: модерация объявлений пассажиров (просмотр и удаление).
function RideRequestsSection({ requests, today, search }) {
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return requests.filter((request) => includesText([request.from, request.to, request.ownerName, request.phone, request.comment], needle))
  }, [requests, search])

  async function remove(request) {
    if (!window.confirm(`Удалить объявление пассажира «${request.from} → ${request.to}» (${request.ownerName})?`)) return
    setBusyId(request.id)
    setError('')
    try {
      await deleteRideRequest(request)
    } catch (deleteError) {
      setError(deleteError.message)
    } finally {
      setBusyId('')
    }
  }

  return (
    <Card title="Объявления пассажиров" count={filtered.length} subtitle="Показаны сегодняшние и будущие. Прошедшие на сайте не видны.">
      {error && <p className={styles.error} role="alert">{error}</p>}
      {filtered.length ? filtered.map((request) => (
        <Row
          key={request.id}
          title={<>{request.from} → {request.to}{request.date === today && <Badge>сегодня</Badge>}</>}
          actions={(
            <button type="button" className={styles.dangerButton} disabled={busyId === request.id} onClick={() => remove(request)}>Удалить</button>
          )}
        >
          <small>{request.date}{request.time ? ` в ${request.time}` : ''} · мест: {request.seats}{request.price ? ` · ${request.price}` : ''}</small>
          <small>{request.ownerName} · <a href={`tel:${request.phone}`}>{request.phone}</a> · опубликовано {formatDateTime(request.createdAt)}</small>
          {request.comment && <small>{request.comment}</small>}
        </Row>
      )) : <EmptyRow>Объявлений пассажиров нет.</EmptyRow>}
    </Card>
  )
}

export default RideRequestsSection
