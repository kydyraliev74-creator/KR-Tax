import { t } from '../../shared/i18n/i18n.js'
// Строки состояния под шапкой: «Загружаем данные…» и ошибка Firebase.
function DataStatus({ loading, error }) {
  return (
    <>
      {loading && <p className="firebase-status" role="status">{t('Загружаем данные…')}</p>}
      {error && <p className="form-error firebase-error" role="alert">{error}</p>}
    </>
  )
}

export default DataStatus
