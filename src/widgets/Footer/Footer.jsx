import { useState } from 'react'
import taxiEmblem from '../../assets/components/svg/taxi-emblem.svg'

function Footer({ supportDetails }) {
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

  return (
    <footer className="site-footer">
      <a className="footer-brand" href="#top" aria-label="KR Taxi — наверх">
        <img src={taxiEmblem} alt="" />
        <span>KR Taxi</span>
      </a>
      <p>Поездки по Кыргызстану — просто и удобно.</p>
      <div className="footer-feedback">
        <span>Заметили ошибку программы?</span>
        <a className="footer-feedback-link" href="#">Напишите нам</a>
      </div>
      <div className="footer-actions">
        <button type="button" className="footer-action" onClick={shareSite}>Помочь продвигать сайт</button>
        <button type="button" className="footer-action" onClick={() => setSupportOpen(true)}>Поддержать создателя</button>
      </div>
      <span className="footer-note">© KR Taxi</span>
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