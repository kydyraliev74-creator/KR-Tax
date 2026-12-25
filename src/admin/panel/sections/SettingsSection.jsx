import { useState } from 'react'
import { Card } from '../ui.jsx'
import styles from '../admin.module.scss'

// Раздел «Настройки»: реквизиты поддержки, которые видны в подвале сайта.
function SettingsSection({ supportDetails, onSave }) {
  const [draft, setDraft] = useState(supportDetails)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)

  // Реквизиты изменили в другом окне — обновляем черновик.
  const [lastSaved, setLastSaved] = useState(supportDetails)
  if (supportDetails !== lastSaved) {
    setLastSaved(supportDetails)
    setDraft(supportDetails)
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setMessage(null)
    try {
      await onSave(draft)
      setMessage({ ok: true, text: 'Реквизиты сохранены.' })
    } catch (error) {
      setMessage({ ok: false, text: error.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card title="Реквизиты поддержки" subtitle="Видны посетителям в подвале сайта, в окне «Поддержать создателя».">
      <form className={styles.settings} onSubmit={submit}>
        <label className={styles.label}>Реквизиты
          <textarea
            className={styles.textarea}
            rows="4"
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value)
              setMessage(null)
            }}
            placeholder="Название банка и номер счёта / карты"
          />
        </label>
        {message && <p className={message.ok ? styles.success : styles.error} role="status">{message.text}</p>}
        <div className={styles.rowActions}>
          <button type="submit" className={styles.primaryButton} disabled={saving || draft === supportDetails}>
            {saving ? 'Сохраняем…' : 'Сохранить реквизиты'}
          </button>
          {draft !== supportDetails && (
            <button type="button" className={styles.ghostButton} onClick={() => setDraft(supportDetails)}>Отменить изменения</button>
          )}
        </div>
      </form>
    </Card>
  )
}

export default SettingsSection
