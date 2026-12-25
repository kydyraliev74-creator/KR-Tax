import { useMemo, useState } from 'react'
import Icon from '../../assets/components/svg/Icons.jsx'
import { t } from '../../shared/i18n/i18n.js'
import { transliterate } from '../../shared/i18n/places.js'
import { plural } from '../../shared/text.js'
import EmptyState from '../../shared/ui/EmptyState.jsx'
import SearchBox from '../SearchBox.jsx'
import RequestCard from './RequestCard.jsx'
import RequestFormModal from './RequestFormModal.jsx'
import { createRideRequest, deleteRideRequest } from './requestActions.js'

// Вкладка «Ищут машину»: объявления пассажиров. Водители находят здесь попутчиков и звонят им,
// пассажир публикует своё объявление кнопкой «Я ищу машину» (нужен вход).
function RequestsPage({ requests, today, user, uid, onOpenAccount, onError }) {
  const [search, setSearch] = useState('')
  const [onlyMine, setOnlyMine] = useState(false)
  const [formOpen, setFormOpen] = useState(false)

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return requests
      .filter((request) => request.date >= today)
      .filter((request) => !onlyMine || request.ownerUid === uid)
      .filter((request) => {
        if (!needle) return true
        const text = `${request.from} ${request.to} ${request.comment || ''}`
        return `${text} ${transliterate(text)}`.toLowerCase().includes(needle)
      })
  }, [onlyMine, requests, search, today, uid])
  const mineCount = uid ? requests.filter((request) => request.ownerUid === uid).length : 0

  function openForm() {
    if (!user) {
      onOpenAccount()
      return
    }
    setFormOpen(true)
  }

  async function remove(request) {
    try {
      await deleteRideRequest(request)
      onError('')
    } catch (error) {
      onError(error.message)
    }
  }

  return (
    <div className="requests-page">
      <section className="requests-hero">
        <div>
          <p className="eyebrow">{t('Попутчики')}</p>
          <h1>{t('Ищут машину')}</h1>
          <p>{t('Пассажиры, которым нужна поездка. Водитель, позвоните или напишите напрямую — без посредников.')}</p>
        </div>
        <button type="button" className="primary-button" onClick={openForm}>
          <Icon name="plus" size={18} strokeWidth={2.4} />{t('Я ищу машину')}
        </button>
      </section>

      <div className="requests-toolbar">
        <SearchBox compact search={search} onSearchChange={setSearch} />
        {mineCount > 0 && (
          <button type="button" className={onlyMine ? 'filter-chip active' : 'filter-chip'} aria-pressed={onlyMine} onClick={() => setOnlyMine((value) => !value)}>
            <Icon name="user" size={15} />{t('Мои')} · {mineCount}
          </button>
        )}
      </div>

      <p className="requests-count">{visible.length} {plural(visible.length, 'объявление', 'объявления', 'объявлений')}</p>

      {visible.length ? (
        <div className="requests-list">
          {visible.map((request) => (
            <RequestCard key={request.id} request={request} today={today} mine={Boolean(uid) && request.ownerUid === uid} onDelete={remove} />
          ))}
        </div>
      ) : (
        <EmptyState
          title={t('Пока никто не ищет машину')}
          action={{ label: t('+ Я ищу машину'), onClick: openForm }}
        >
          {t('Опубликуйте объявление — водители, которые едут в вашу сторону, сами вам позвонят.')}
        </EmptyState>
      )}

      {formOpen && (
        <RequestFormModal
          today={today}
          phone={user?.phone}
          onSubmit={(values) => createRideRequest({ user, uid, values })}
          onClose={() => setFormOpen(false)}
        />
      )}
    </div>
  )
}

export default RequestsPage
