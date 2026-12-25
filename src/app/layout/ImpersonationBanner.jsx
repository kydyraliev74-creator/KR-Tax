// Жёлтая полоса режима «Открыть как пользователь»: админ видит сайт от чужого имени.
function ImpersonationBanner({ user, onLeave }) {
  return (
    <div className="impersonation-banner" role="status">
      <span>Вы смотрите сайт от имени <b>{user.name || 'пользователя'}</b> (режим администратора).</span>
      <button type="button" onClick={onLeave}>Вернуться в админ-панель</button>
    </div>
  )
}

export default ImpersonationBanner
