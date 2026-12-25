import Icon from '../assets/components/svg/Icons.jsx'
import { t } from '../shared/i18n/i18n.js'

const STEPS = [
  { icon: 'map', title: 'Выберите направление', text: 'Введите город в поиске или отметьте область и район на карте «Куда ехать?».' },
  { icon: 'car', title: 'Сравните поездки', text: 'Время, цена, свободные места и фото машины — всё видно в карточке.' },
  { icon: 'phone', title: 'Свяжитесь с водителем', text: 'Позвоните или напишите в WhatsApp / Telegram. Без посредников и комиссий.' },
]

// Блок «Как это работает» — три понятных шага для новых посетителей.
function HowItWorks() {
  return (
    <section className="how-it-works" aria-labelledby="how-title">
      <p className="eyebrow">{t('Просто как раз-два-три')}</p>
      <h2 id="how-title">{t('Как это работает')}</h2>
      <ol className="steps">
        {STEPS.map((step, index) => (
          <li key={step.title} className="step" style={{ '--i': index }}>
            <span className="step-icon"><Icon name={step.icon} size={22} /></span>
            <span className="step-number">0{index + 1}</span>
            <h3>{t(step.title)}</h3>
            <p>{t(step.text)}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

export default HowItWorks
