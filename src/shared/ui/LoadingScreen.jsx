import taxiEmblem from '../../assets/components/svg/taxi-emblem.svg'

// Экран загрузки: логотип с мягкой пульсацией и строка статуса.
function LoadingScreen({ children }) {
  return (
    <main className="loading-screen" role="status">
      <img src={taxiEmblem} alt="" />
      <span className="loading-bar" aria-hidden="true" />
      <p>{children}</p>
    </main>
  )
}

export default LoadingScreen
