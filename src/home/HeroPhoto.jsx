import photo1280 from '../assets/components/image/ala-archa-1280.jpg'
import photo1920 from '../assets/components/image/ala-archa-1920.jpg'
import { t } from '../shared/i18n/i18n.js'

// Фон первого экрана: настоящее фото гор — ущелье Ала-Арча зимой (Чуйская область).
// Лицензия CC BY-SA 4.0 требует указать автора и лицензию — подпись в правом нижнем углу.
const PHOTO_PAGE = 'https://commons.wikimedia.org/wiki/File:Ala-Archa_in_winter.jpg'
const LICENSE_PAGE = 'https://creativecommons.org/licenses/by-sa/4.0/deed.ru'

function HeroPhoto() {
  return (
    <>
      <div className="hero-bg" aria-hidden="true">
        <img
          className="hero-photo"
          src={photo1920}
          srcSet={`${photo1280} 1280w, ${photo1920} 1920w`}
          sizes="(max-width: 900px) 1280px, 1920px"
          alt=""
          fetchPriority="high"
          decoding="async"
        />
        <span className="hero-shade" />
        <span className="hero-glow" />
      </div>
      <p className="hero-credit">
        {t('Фото')}: <a href={PHOTO_PAGE} target="_blank" rel="noreferrer">{t('Ала-Арча')} · Nuraikaaah</a>,{' '}
        <a href={LICENSE_PAGE} target="_blank" rel="noreferrer">CC BY-SA 4.0</a>
      </p>
    </>
  )
}

export default HeroPhoto
