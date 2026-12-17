import { useState } from 'react'
import taxiEmblem from '../../assets/components/svg/taxi-emblem.svg'

function Footer({ supportDetails, user, onNavigate, onOpenAccount }) {
  const [supportOpen, setSupportOpen] = useState(false)

  async function shareSite() {
    const shareData = {
      title: 'KR Taxi',
      text: 'Зарегистрируйтесь в нашем удобном сайте, Мы ждём вас!',
      url: window.location.origin,
    }
    if (navigator.share) {
      try {
        await navigator.share(shareData)
      } catch (error) {
        if (error instanceof Error && error.name !== 'AbortError') throw error
      }
      return
    }
    await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`)
    window.alert('Ссылка и приглашение скопированы. Поделитесь ими в удобном приложении.')
  }

  function navigate(tab) {
    onNavigate(tab)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <footer className="site-footer">
      <div className="footer-brand-column">
        <a className="footer-brand" href="#top" aria-label="KR Taxi — наверх">
          <img src={taxiEmblem} alt="" />
          <span>KR Taxi</span>
        </a>
        <p className="footer-tagline">Поездки по Кыргызстану — просто и удобно.</p>
        <div className="footer-socials" aria-label="Поделиться и поддержать">
          <button type="button" className="footer-social-button" onClick={shareSite} aria-label="Поделиться сайтом" title="Поделиться сайтом">
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 13v6h14v-6" />
            </svg>
          </button>
          <button type="button" className="footer-social-button" onClick={() => setSupportOpen(true)} aria-label="Поддержать создателя" title="Поддержать создателя">
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M20.8 8.8c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3Z" />
            </svg>
          </button>
        </div>
        <span className="footer-note">© {new Date().getFullYear()} KR Taxi. Все права защищены.</span>
      </div>

      <nav className="footer-links" aria-label="О сервисе">
        <h2>О сервисе</h2>
        <button type="button" onClick={() => navigate('Сегодня')}>Все поездки</button>
        <button type="button" onClick={() => navigate('По дате')}>По дате</button>
      </nav>

      <nav className="footer-links" aria-label="Аккаунт">
        <h2>Аккаунт</h2>
        {user ? (
          <>
            <button type="button" onClick={() => navigate('История поездок')}>История поездок</button>
            <button type="button" onClick={() => navigate('Профиль')}>Профиль</button>
            {user.role === 'driver' && <button type="button" onClick={() => navigate('Мои Обьявления')}>Мои объявления</button>}
          </>
        ) : (
          <button type="button" onClick={onOpenAccount}>Войти или зарегистрироваться</button>
        )}
      </nav>

      <div className="footer-links footer-help">
        <h2>Поддержка</h2>
        <p>Связывайтесь с водителем напрямую и поддерживайте развитие сервиса.</p>
        <button type="button" onClick={shareSite}>Поделиться сайтом</button>
        <button type="button" onClick={() => setSupportOpen(true)}>Поддержать создателя</button>
      </div>

      {supportOpen && (
        <div className="support-backdrop" onMouseDown={() => setSupportOpen(false)}>
          <section className="support-dialog" role="dialog" aria-modal="true" aria-labelledby="support-title" onMouseDown={(event) => event.stopPropagation()}>
            <button type="button" className="close-button" onClick={() => setSupportOpen(false)} aria-label="Закрыть">×</button>
            <p className="eyebrow">Спасибо за поддержку</p>
            <h2 id="support-title">Поддержать создателя</h2>
            {supportDetails
              ? <p className="support-details">{supportDetails}</p>
              : <p className="support-details">Реквизиты для перевода пока не указаны. Администратор сайта может добавить их в панели управления.</p>}
          </section>
        </div>
      )}
    </footer>
  )
}

export default Footer