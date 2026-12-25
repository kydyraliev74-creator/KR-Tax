import { useState } from 'react'
import taxiEmblem from '../../assets/components/svg/taxi-emblem.svg'
import Icon from '../../assets/components/svg/Icons.jsx'
import { TABS } from '../../app/router/routes.js'
import Modal from '../../shared/ui/Modal.jsx'
import { t } from '../../shared/i18n/i18n.js'

// Подвал: призыв для водителей, ссылки, «Поделиться» и «Поддержать создателя».
function Footer({ supportDetails, user, onNavigate, onOpenAccount }) {
  const [supportOpen, setSupportOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  async function shareSite() {
    const shareData = {
      title: 'KR Taxi',
      text: t('KR Taxi — поездки по Кыргызстану напрямую с водителем.'),
      url: window.location.origin,
    }
    if (navigator.share) {
      try {
        await navigator.share(shareData)
      } catch {
        // пользователь закрыл окно «Поделиться» — ничего не делаем
      }
      return
    }
    try {
      await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt(t('Скопируйте ссылку:'), shareData.url)
    }
  }

  function navigate(tab) {
    onNavigate(tab)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const isDriver = user?.role === 'driver'

  return (
    <footer className="site-footer">
      <section className="footer-cta">
        <div>
          <p className="eyebrow">{t('Для водителей')}</p>
          <h2>{t('Есть машина и свободные места?')}</h2>
          <p>{t('Публикуйте поездки бесплатно — пассажиры сами напишут вам в WhatsApp или Telegram.')}</p>
        </div>
        <button
          type="button"
          className="primary-button large"
          onClick={() => (isDriver ? navigate(TABS.myAds) : onOpenAccount())}
        >
          {isDriver ? t('Мои поездки') : t('Стать водителем')}
          <Icon name="arrowRight" size={18} />
        </button>
      </section>

      <div className="footer-grid">
        <div className="footer-brand-column">
          <a className="footer-brand" href="#top" aria-label={t('KR Taxi — наверх')}>
            <img src={taxiEmblem} alt="" />
            <span>KR Taxi</span>
          </a>
          <p className="footer-tagline">{t('Междугородние поездки по Кыргызстану — честно, удобно и без комиссий.')}</p>
          <div className="footer-socials">
            <button type="button" className="footer-social-button" onClick={shareSite} aria-label={t('Поделиться сайтом')} title={t('Поделиться сайтом')}>
              <Icon name={copied ? 'check' : 'share'} size={18} />
            </button>
            <button type="button" className="footer-social-button" onClick={() => setSupportOpen(true)} aria-label={t('Поддержать создателя')} title={t('Поддержать создателя')}>
              <Icon name="heart" size={18} />
            </button>
          </div>
        </div>

        <nav className="footer-links" aria-label={t('Поездки')}>
          <h2>{t('Поездки')}</h2>
          <button type="button" onClick={() => navigate(TABS.today)}>{t('Сегодня')}</button>
          <button type="button" onClick={() => navigate(TABS.byDate)}>{t('Все поездки')}</button>
          {isDriver && <button type="button" onClick={() => navigate(TABS.myAds)}>{t('Мои поездки')}</button>}
        </nav>

        <nav className="footer-links" aria-label={t('Аккаунт')}>
          <h2>{t('Аккаунт')}</h2>
          {user ? (
            <>
              <button type="button" onClick={() => navigate(TABS.profile)}>{t('Профиль')}</button>
              <button type="button" onClick={() => navigate(TABS.history)}>{t('История поездок')}</button>
              <button type="button" onClick={() => navigate(TABS.reviews)}>{t('Мои отзывы')}</button>
            </>
          ) : (
            <button type="button" onClick={onOpenAccount}>{t('Войти или зарегистрироваться')}</button>
          )}
        </nav>

        <div className="footer-links">
          <h2>{t('Сервис')}</h2>
          <button type="button" onClick={shareSite}>{copied ? t('Ссылка скопирована ✓') : t('Поделиться сайтом')}</button>
          <button type="button" onClick={() => setSupportOpen(true)}>{t('Поддержать создателя')}</button>
          <span className="footer-hint">{t('В экстренной ситуации звоните 112')}</span>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} KR Taxi. {t('Все права защищены.')}</span>
        <span>{t('Сделано в Кыргызстане')}</span>
      </div>
      <div className="footer-wordmark" aria-hidden="true">KR TAXI</div>

      {supportOpen && (
        <Modal id="support" eyebrow={t('Спасибо за поддержку')} title={t('Поддержать создателя')} onClose={() => setSupportOpen(false)} className="support-dialog">
          <p className="support-details">
            {supportDetails || t('Реквизиты для перевода пока не указаны. Администратор сайта может добавить их в панели управления.')}
          </p>
        </Modal>
      )}
    </footer>
  )
}

export default Footer
