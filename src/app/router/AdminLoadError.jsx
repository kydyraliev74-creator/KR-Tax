// Экран «Не удалось открыть админ-панель», если Firebase не дал загрузить профиль админа.
function AdminLoadError({ message, onSwitchAccount }) {
  return (
    <main className="main-content">
      <section className="profile-page">
        <h1>Не удалось открыть админ-панель</h1>
        <p className="form-error" role="alert">
          Firebase не дал загрузить профиль администратора: {message}
        </p>
        <p className="account-notice">
          Чаще всего это значит, что новые правила Firestore не опубликованы. Firebase Console → Firestore Database →
          Rules → вставьте содержимое файла firestore.rules → Publish. Затем обновите страницу.
        </p>
        <button type="button" className="submit-button" onClick={() => window.location.reload()}>Обновить страницу</button>
        <button type="button" className="auth-secondary-button" onClick={onSwitchAccount}>
          Войти другим аккаунтом (например, через Gmail)
        </button>
      </section>
    </main>
  )
}

export default AdminLoadError
