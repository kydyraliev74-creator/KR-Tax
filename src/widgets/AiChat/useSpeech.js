import { useEffect, useRef, useState } from 'react'

// Голос в чате — бесплатно, средствами браузера:
// • useVoiceInput — диктовка сообщения (распознавание речи; есть в Chrome, Edge, Safari);
// • useReadAloud — чтение ответа вслух (синтез речи; есть почти везде).

const Recognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

export function useVoiceInput(onText) {
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef(null)
  const onTextRef = useRef(onText)

  useEffect(() => {
    onTextRef.current = onText
  })

  useEffect(() => () => recognitionRef.current?.abort(), [])

  function start() {
    if (!Recognition || listening) return
    const recognition = new Recognition()
    recognition.lang = { ky: 'ky-KG', en: 'en-US' }[document.documentElement.lang] || 'ru-RU'
    recognition.interimResults = true
    recognition.continuous = false
    recognition.onresult = (event) => {
      const text = Array.from(event.results).map((result) => result[0].transcript).join('')
      onTextRef.current(text)
    }
    recognition.onend = () => setListening(false)
    recognition.onerror = () => setListening(false)
    recognitionRef.current = recognition
    recognition.start()
    setListening(true)
  }

  function stop() {
    recognitionRef.current?.stop()
    setListening(false)
  }

  return { supported: Boolean(Recognition), listening, start, stop }
}

// Убираем разметку Markdown, чтобы не читались звёздочки и решётки.
function toSpeech(text) {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[*_`#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function useReadAloud() {
  const [speakingId, setSpeakingId] = useState(null)
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window

  useEffect(() => () => {
    if (supported) window.speechSynthesis.cancel()
  }, [supported])

  function toggle(id, text) {
    if (!supported) return
    window.speechSynthesis.cancel()
    if (speakingId === id) {
      setSpeakingId(null)
      return
    }
    const utterance = new SpeechSynthesisUtterance(toSpeech(text))
    // Кыргызские буквы ң, ө, ү → кыргызский голос; другая кириллица → русский; латиница → английский.
    // Если кыргызского голоса в браузере нет, браузер прочитает голосом по умолчанию.
    utterance.lang = /[ңөү]/i.test(text) ? 'ky-KG' : /[а-яё]/i.test(text) ? 'ru-RU' : 'en-US'
    const voice = window.speechSynthesis.getVoices().find((item) => item.lang.startsWith(utterance.lang.slice(0, 2)))
    if (voice) utterance.voice = voice
    utterance.rate = 1.02
    utterance.onend = () => setSpeakingId((current) => (current === id ? null : current))
    utterance.onerror = utterance.onend
    setSpeakingId(id)
    window.speechSynthesis.speak(utterance)
  }

  function stop() {
    if (supported) window.speechSynthesis.cancel()
    setSpeakingId(null)
  }

  return { supported, speakingId, toggle, stop }
}
