import { useEffect, useRef, useState } from 'react'
import Icon from '../../assets/components/svg/Icons.jsx'
import { PhotoSourceOptions } from '../../shared/ui/PhotoSourcePicker.jsx'
import { prepareChatImage } from './chatImage.js'
import { MAX_MESSAGE_LENGTH } from './useGeminiChat.js'
import { useVoiceInput } from './useSpeech.js'
import styles from './AiChat.module.scss'
import { t } from '../../shared/i18n/i18n.js'

// Поле ввода: текст, фото (📎), голосовой ввод (🎤) и кнопка «Отправить» / «Стоп».
// Enter — отправить, Shift+Enter — новая строка.
// draft — { text, key }: текст вопроса, возвращённый кнопкой «Изменить вопрос».
function ChatComposer({ streaming, disabled, onSend, onStop, onError, focusKey, draft }) {
  const [text, setText] = useState('')
  const [draftKey, setDraftKey] = useState(draft?.key)
  if (draft && draft.key !== draftKey) {
    setDraftKey(draft.key)
    setText(draft.text)
  }
  const [image, setImage] = useState(null)
  const [busyImage, setBusyImage] = useState(false)
  const [photoMenuOpen, setPhotoMenuOpen] = useState(false)
  const inputRef = useRef(null)
  const wrapRef = useRef(null)
  const voice = useVoiceInput((spoken) => setText(spoken))

  // Меню «Галерея / Камера / Файлы» закрывается кликом мимо него или клавишей Esc.
  useEffect(() => {
    if (!photoMenuOpen) return undefined
    function closeOnOutside(event) {
      if (!wrapRef.current?.contains(event.target)) setPhotoMenuOpen(false)
    }
    function closeOnEscape(event) {
      if (event.key === 'Escape') setPhotoMenuOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [photoMenuOpen])

  useEffect(() => {
    if (!disabled) inputRef.current?.focus({ preventScroll: true })
  }, [focusKey, disabled, draftKey])

  useEffect(() => {
    const element = inputRef.current
    if (!element) return
    element.style.height = 'auto'
    element.style.height = `${Math.min(element.scrollHeight, 160)}px`
  }, [text])

  function submit() {
    if (streaming || disabled) return
    if (voice.listening) voice.stop()
    if (onSend(text, image)) {
      setText('')
      setImage(null)
    }
  }

  async function attach(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    setPhotoMenuOpen(false)
    if (!file) return
    setBusyImage(true)
    try {
      setImage(await prepareChatImage(file))
    } catch (imageError) {
      onError(imageError instanceof Error ? imageError.message : t('Не удалось прочитать фото.'))
    } finally {
      setBusyImage(false)
    }
  }

  // Фото можно вставить из буфера обмена (Ctrl+V).
  function paste(event) {
    const file = [...(event.clipboardData?.files || [])].find((item) => item.type.startsWith('image/'))
    if (file) {
      event.preventDefault()
      attach({ target: { files: [file], value: '' } })
    }
  }

  const canSend = (text.trim() || image) && !disabled

  return (
    <div className={styles.composerWrap} ref={wrapRef}>
      {photoMenuOpen && (
        <div className={styles.photoMenu}>
          <PhotoSourceOptions disabled={disabled || busyImage} onChange={attach} />
        </div>
      )}
      {image && (
        <div className={styles.attachPreview}>
          <img src={image.preview} alt={t('Фото к сообщению')} />
          <button type="button" onClick={() => setImage(null)} aria-label={t('Убрать фото')}><Icon name="close" size={14} /></button>
        </div>
      )}
      <form
        className={styles.composer}
        data-listening={voice.listening}
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <button
          type="button"
          className={styles.toolButton}
          onClick={() => setPhotoMenuOpen((open) => !open)}
          disabled={disabled || busyImage}
          data-open={photoMenuOpen}
          aria-expanded={photoMenuOpen}
          aria-label={t('Прикрепить фото')}
          title={t('Прикрепить фото')}
        >
          <Icon name={busyImage ? 'clock' : 'image'} size={19} />
        </button>
        <textarea
          ref={inputRef}
          rows={1}
          value={text}
          maxLength={MAX_MESSAGE_LENGTH}
          disabled={disabled}
          placeholder={voice.listening ? t('Говорите, я слушаю…') : t('Напишите сообщение…')}
          aria-label={t('Сообщение для ИИ')}
          onChange={(event) => setText(event.target.value)}
          onPaste={paste}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              submit()
            }
          }}
        />
        {voice.supported && !streaming && (
          <button
            type="button"
            className={styles.toolButton}
            data-active={voice.listening}
            onClick={voice.listening ? voice.stop : voice.start}
            disabled={disabled}
            aria-label={voice.listening ? t('Остановить запись') : t('Сказать голосом')}
            title={voice.listening ? t('Остановить запись') : t('Сказать голосом')}
          >
            <Icon name="mic" size={19} />
          </button>
        )}
        {streaming ? (
          <button type="button" className={`${styles.send} ${styles.stop}`} onClick={onStop} aria-label={t('Остановить ответ')} title={t('Остановить')}>
            <Icon name="stop" size={16} />
          </button>
        ) : (
          <button type="submit" className={styles.send} disabled={!canSend} aria-label={t('Отправить')} title={t('Отправить (Enter)')}>
            <Icon name="arrowUp" size={19} strokeWidth={2.4} />
          </button>
        )}
      </form>
    </div>
  )
}

export default ChatComposer
