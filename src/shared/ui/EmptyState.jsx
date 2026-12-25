// Заглушка «пока пусто»: иконка, заголовок, пояснение и необязательная кнопка действия.
// action — { label, onClick }.
function EmptyState({ icon, title, children, action }) {
  return (
    <div className="empty-state">
      {icon && <div className="empty-icon" aria-hidden="true">{icon}</div>}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action && <button type="button" className="ghost-button" onClick={action.onClick}>{action.label}</button>}
    </div>
  )
}

export default EmptyState
