import { useLayoutEffect, useRef, useState } from 'react'
import { PHONE_MASK, formatPhoneMask, phoneMaskCaret, toLocalPhoneDigits } from '../../utils.js'

// Поле номера Кыргызстана с маской «+996 ___ ___ ___»: цифры встают на место прочерков.
// Понимает ввод и вставку в любом виде: 773656576, 0773656576, 996773656576, +996 773 656 576.
// В форму (FormData) уходит значение вида «+996 773 656 576».
function PhoneInput({ name = 'phone', required = true, autoComplete = 'tel', ...rest }) {
  const inputRef = useRef(null)
  const [digits, setDigits] = useState('')
  const [focused, setFocused] = useState(false)
  const showMask = focused || digits.length > 0
  const value = showMask ? formatPhoneMask(digits) : ''

  // Курсор всегда стоит сразу после последней введённой цифры.
  useLayoutEffect(() => {
    const input = inputRef.current
    if (!input || document.activeElement !== input) return
    const caret = phoneMaskCaret(digits)
    input.setSelectionRange(caret, caret)
  }, [digits, focused])

  function handleChange(event) {
    const next = toLocalPhoneDigits(event.target.value)
    // Стёрли пробел или прочерк (цифры не изменились, текст стал короче) — стираем последнюю цифру.
    if (next === digits && event.target.value.length < value.length) {
      setDigits(digits.slice(0, -1))
      return
    }
    setDigits(next)
  }

  return (
    <input
      {...rest}
      ref={inputRef}
      name={name}
      type="tel"
      inputMode="numeric"
      autoComplete={autoComplete}
      required={required}
      placeholder={PHONE_MASK}
      value={value}
      onChange={handleChange}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onClick={(event) => {
        const caret = phoneMaskCaret(digits)
        event.currentTarget.setSelectionRange(caret, caret)
      }}
    />
  )
}

export default PhoneInput
