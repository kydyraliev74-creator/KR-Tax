import { useState } from 'react'
import PhotoSourcePicker from '../../shared/ui/PhotoSourcePicker.jsx'
import { getLocale, t } from '../../shared/i18n/i18n.js'

function compareNews(first, second) {
  const trendingDifference = Number(Boolean(second.isTrending)) - Number(Boolean(first.isTrending))
  if (trendingDifference) return trendingDifference
  return String(second.publishedAt || '').localeCompare(String(first.publishedAt || ''))
}

function getNewsUrl(value) {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

// «2026-11-12» → «12 ноября 2026».
function formatNewsDate(value) {
  const date = new Date(`${value}T12:00:00`)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(getLocale(), { day: 'numeric', month: 'long', year: 'numeric' })
}

function NewsFeed({ items, error }) {
  const [filter, setFilter] = useState('all')
  const sortedItems = [...items].sort(compareNews)
  let visibleItems
  if (filter === 'kg') {
    visibleItems = sortedItems.filter((item) => item.region === 'kg').slice(0, 8)
  } else if (filter === 'world') {
    visibleItems = sortedItems.filter((item) => item.region === 'world').slice(0, 8)
  } else {
    const kyrgyzNews = sortedItems.filter((item) => item.region === 'kg')
    const worldNews = sortedItems.filter((item) => item.region === 'world')
    const localCount = Math.min(5, kyrgyzNews.length)
    visibleItems = [
      ...kyrgyzNews.slice(0, localCount),
      ...worldNews.slice(0, 8 - localCount),
    ]
  }

  return (
    <section className="news-section" aria-labelledby="news-title">
      <header className="news-section-header">
        <div>
          <p className="eyebrow">{t('Кыргызстан и мир')}</p>
          <h2 id="news-title">{t('Самые обсуждаемые новости')}</h2>
        </div>
        <div className="news-filters" role="group" aria-label={t('Фильтр новостей')}>
          {[
            { value: 'all', label: 'Все' },
            { value: 'kg', label: 'Кыргызстан' },
            { value: 'world', label: 'Мир' },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              className={filter === option.value ? 'news-filter active' : 'news-filter'}
              aria-pressed={filter === option.value}
              onClick={() => setFilter(option.value)}
            >
              {t(option.label)}
            </button>
          ))}
        </div>
      </header>

      {error && <p className="form-error" role="alert">{error}</p>}
      {visibleItems.length ? (
        <div className="news-feed">
          {visibleItems.map((item) => {
            const url = getNewsUrl(item.url)
            return (
              <article className="news-item" key={item.id}>
                {item.image && <img className="news-item-image" src={item.image} alt={item.title} loading="lazy" />}
                <div className="news-item-body">
                  <div className="news-item-meta">
                    <span>{item.region === 'kg' ? t('Кыргызстан') : t('Мир')}</span>
                    {item.isTrending && <span className="news-trending">{t('В тренде')}</span>}
                    {item.demo && <span className="news-demo">{t('Демо')}</span>}
                    {item.publishedAt && <time dateTime={item.publishedAt}>{formatNewsDate(item.publishedAt)}</time>}
                  </div>
                  <h3>{url ? <a href={url} target="_blank" rel="noreferrer">{item.title}</a> : item.title}</h3>
                  {item.summary && <p>{item.summary}</p>}
                  {item.source && <span className="news-source">{item.source}</span>}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="news-empty">
          <h3>{error ? t('Не удалось загрузить новости') : t('Пока нет новостей')}</h3>
          <p>{error ? t('Попробуйте обновить страницу позже.') : t('Администратор добавит новости в панели управления.')}</p>
        </div>
      )}
      <p className="news-editorial-note">{t('Подборку новостей формирует администрация KR Taxi.')}</p>
    </section>
  )
}

function NewsManagement({ items, today, onSave, onDelete, compressPhoto }) {
  const [editingNews, setEditingNews] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [image, setImage] = useState('')
  const [photoProcessing, setPhotoProcessing] = useState(false)

  async function handlePhotoChange(event) {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return

    setPhotoProcessing(true)
    setError('')
    try {
      setImage(await compressPhoto(file))
    } catch (photoError) {
      setError(photoError instanceof Error ? photoError.message : 'Не удалось обработать фотографию.')
    } finally {
      setPhotoProcessing(false)
    }
  }

  async function submitNews(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const newsItem = {
      title: String(form.get('title') || '').trim(),
      summary: String(form.get('summary') || '').trim(),
      source: String(form.get('source') || '').trim(),
      url: String(form.get('url') || '').trim(),
      region: String(form.get('region') || 'kg'),
      publishedAt: String(form.get('publishedAt') || today),
      isTrending: form.get('isTrending') === 'on',
      image,
      imageStoragePath: image ? editingNews?.imageStoragePath || '' : '',
    }

    if (!image) {
      setError('Добавьте фотографию новости.')
      return
    }

    setSaving(true)
    setError('')
    try {
      await onSave(newsItem, editingNews?.id)
      setEditingNews(null)
      setImage('')
      formElement.reset()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Не удалось сохранить новость.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteNews(item) {
    if (!window.confirm(`Удалить новость «${item.title}»?`)) return
    setError('')
    try {
      await onDelete(item.id)
      if (editingNews?.id === item.id) {
        setEditingNews(null)
        setImage('')
      }
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Не удалось удалить новость.')
    }
  }

  return (
    <section className="admin-news-manager">
      <div className="admin-section-heading">
        <div><p className="eyebrow">Главная страница</p><h2>Новости <span>{items.length}</span></h2></div>
      </div>
      <form className="news-admin-form" key={editingNews?.id || 'new-news'} onSubmit={submitNews}>
        <label>Заголовок
          <input name="title" required maxLength="160" defaultValue={editingNews?.title || ''} placeholder="Заголовок новости" />
        </label>
        <label>Краткое описание
          <textarea name="summary" rows="2" maxLength="400" defaultValue={editingNews?.summary || ''} placeholder="Коротко о главном" />
        </label>
        <PhotoSourcePicker
          label="Фотография новости"
          hint="Обязательно · JPG, PNG или WebP · до 10 МБ"
          disabled={photoProcessing || saving}
          onChange={handlePhotoChange}
        />
        {image && (
          <div className="news-image-preview">
            <img src={image} alt="Предпросмотр фотографии новости" />
            <button type="button" className="sign-out-button" onClick={() => setImage('')} disabled={saving}>
              Удалить фото
            </button>
          </div>
        )}
        {photoProcessing && <p className="photo-status" role="status">Обрабатываем фотографию…</p>}
        <div className="news-admin-row">
          <label>Регион
            <select name="region" defaultValue={editingNews?.region || 'kg'}>
              <option value="kg">Кыргызстан</option>
              <option value="world">Другие страны</option>
            </select>
          </label>
          <label>Дата
            <input name="publishedAt" type="date" required defaultValue={editingNews?.publishedAt || today} />
          </label>
        </div>
        <div className="news-admin-row">
          <label>Источник
            <input name="source" required maxLength="80" defaultValue={editingNews?.source || ''} placeholder="Например, 24.kg" />
          </label>
          <label>Ссылка на публикацию
            <input name="url" type="url" required defaultValue={editingNews?.url || ''} placeholder="https://..." />
          </label>
        </div>
        <label className="news-trending-toggle">
          <input name="isTrending" type="checkbox" defaultChecked={Boolean(editingNews?.isTrending)} />
          Отметить как обсуждаемую новость
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="news-admin-actions">
          <button type="submit" className="submit-button" disabled={saving || photoProcessing}>
            {photoProcessing ? 'Обрабатываем фото…' : saving ? 'Сохраняем…' : editingNews ? 'Сохранить изменения' : 'Добавить новость'}
          </button>
          {editingNews && <button type="button" className="sign-out-button" onClick={() => {
            setEditingNews(null)
            setImage('')
          }}>Отмена</button>}
        </div>
      </form>

      <div className="news-admin-list">
        {items.map((item) => (
          <article className="news-admin-item" key={item.id}>
            <div>
              <strong>{item.title}</strong>
              <small>{item.region === 'kg' ? t('Кыргызстан') : t('Мир')} · {item.publishedAt} · {item.source}</small>
            </div>
            <div>
              <button type="button" className="news-admin-edit" onClick={() => {
                setError('')
                setEditingNews(item)
                setImage(item.image || '')
              }}>Изменить</button>
              <button type="button" className="moderation-delete" onClick={() => deleteNews(item)}>Удалить</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

export { NewsFeed, NewsManagement }
