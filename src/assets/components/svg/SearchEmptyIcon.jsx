// Лупа с минусом — «ничего не найдено». Цвет и толщина линий задаются в CSS (.empty-icon svg).
function SearchEmptyIcon() {
  return (
    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2M8.5 11h5" /></svg>
  )
}

export default SearchEmptyIcon
