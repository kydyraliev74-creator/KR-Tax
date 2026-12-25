import AuthPage from '../../widgets/Auth/AuthPage.jsx'

// Отдельная страница входа / регистрации / настройки профиля (без шапки и подвала, как /admin).
function AccountRoute({ theme, modal, smsEnabled }) {
  return (
    <div className="app-shell" data-theme={theme}>
      <AuthPage modal={modal} smsEnabled={smsEnabled} />
    </div>
  )
}

export default AccountRoute
