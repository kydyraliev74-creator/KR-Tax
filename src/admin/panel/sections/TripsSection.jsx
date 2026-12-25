import { useMemo, useState } from 'react'
import { TRIP_STATUS_TONE } from '../../../shared/tripStatus.js'
import { TRIP_STATUSES, downloadCsv, formatDateTime, includesText } from '../adminUtils.js'
import { Badge, Card, EmptyRow, Row, Toolbar } from '../ui.jsx'
import styles from '../admin.module.scss'

// Раздел «Поездки»: запросы на бронирование, смена статуса и удаление.
function TripsSection({ trips, today, search, usersById, actions }) {
  const [status, setStatus] = useState('all')

  const filteredTrips = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return trips
      .filter((trip) => status === 'all' || (trip.status || TRIP_STATUSES[0]) === status)
      .filter((trip) => includesText([trip.from, trip.to, trip.driverName, trip.driverPhone, trip.clientPhone, usersById.get(trip.clientUid)?.name], needle))
      .sort((a, b) => String(b.requestedAt || '').localeCompare(String(a.requestedAt || '')))
  }, [search, status, trips, usersById])

  function exportTrips() {
    downloadCsv(`krtaxi-trips-${today}.csv`, [
      { label: 'Откуда', value: (trip) => trip.from },
      { label: 'Куда', value: (trip) => trip.to },
      { label: 'Дата', value: (trip) => trip.date },
      { label: 'Время', value: (trip) => trip.time },
      { label: 'Цена', value: (trip) => trip.price },
      { label: 'Клиент', value: (trip) => trip.passengerName || usersById.get(trip.clientUid)?.name || '' },
      { label: 'Мест', value: (trip) => trip.seats || 1 },
      { label: 'Телефон клиента', value: (trip) => trip.clientPhone },
      { label: 'Водитель', value: (trip) => trip.driverName },
      { label: 'Телефон водителя', value: (trip) => trip.driverPhone },
      { label: 'Статус', value: (trip) => trip.status || TRIP_STATUSES[0] },
      { label: 'Запрошено', value: (trip) => formatDateTime(trip.requestedAt) },
    ], filteredTrips)
  }

  return (
    <Card title="Запросы на поездки" count={filteredTrips.length}>
      <Toolbar onExport={exportTrips}>
        <select className={styles.select} value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Фильтр по статусу">
          <option value="all">Все статусы</option>
          {TRIP_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </Toolbar>
      {filteredTrips.length ? filteredTrips.map((trip) => {
        const client = usersById.get(trip.clientUid)
        const tripStatus = trip.status || TRIP_STATUSES[0]
        return (
          <Row
            key={trip.id}
            title={<>{trip.from} → {trip.to} <Badge tone={TRIP_STATUS_TONE[tripStatus]}>{tripStatus}</Badge></>}
            actions={(
              <>
                <select
                  className={styles.select}
                  value={tripStatus}
                  disabled={actions.busyId === trip.id}
                  onChange={(event) => actions.changeTripStatus(trip, event.target.value)}
                  aria-label="Статус поездки"
                >
                  {TRIP_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
                <button type="button" className={styles.dangerButton} disabled={actions.busyId === trip.id} onClick={() => actions.deleteTrip(trip)}>Удалить</button>
              </>
            )}
          >
            <small>{trip.date} в {trip.time} · {trip.price} · запрошено {formatDateTime(trip.requestedAt)}</small>
            <small>
              Клиент: {trip.passengerName || client?.name || '—'} · мест: {trip.seats || 1} · <a href={`tel:${trip.clientPhone}`}>{trip.clientPhone}</a>
              {' · '}Водитель: {trip.driverName} · <a href={`tel:${trip.driverPhone}`}>{trip.driverPhone}</a>
            </small>
          </Row>
        )
      }) : <EmptyRow>Запросов не найдено.</EmptyRow>}
    </Card>
  )
}

export default TripsSection
