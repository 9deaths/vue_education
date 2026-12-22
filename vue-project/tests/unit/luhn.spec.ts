import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { formatCardNumber, isValidCardNumber, isValidExpiry } from '../../app/utils/luhn'

describe('isValidCardNumber', () => {
  it('принимает валидный номер', () => {
    expect(isValidCardNumber('4111111111111111')).toBe(true)
  })

  it('принимает номер с пробелами', () => {
    expect(isValidCardNumber('4111 1111 1111 1111')).toBe(true)
  })

  it('отклоняет неверный номер', () => {
    expect(isValidCardNumber('4111111111111112')).toBe(false)
  })

  it('отклоняет слишком короткий номер', () => {
    expect(isValidCardNumber('4111')).toBe(false)
  })
})

describe('formatCardNumber', () => {
  it('группирует цифры по четыре', () => {
    expect(formatCardNumber('4111111111111111')).toBe('4111 1111 1111 1111')
  })

  it('обрезает до 16 цифр', () => {
    expect(formatCardNumber('41111111111111119999')).toBe('4111 1111 1111 1111')
  })
})

describe('isValidExpiry', () => {
  beforeEach(() => {
    // Фиксируем «текущую» дату: 15 июня 2026.
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 5, 15))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('принимает срок в будущем году', () => {
    expect(isValidExpiry('06/27')).toBe(true)
  })

  it('принимает срок в текущем месяце', () => {
    expect(isValidExpiry('06/26')).toBe(true)
  })

  it('отклоняет прошедший месяц текущего года', () => {
    expect(isValidExpiry('05/26')).toBe(false)
  })

  it('отклоняет прошедший год', () => {
    expect(isValidExpiry('12/25')).toBe(false)
  })

  it('отклоняет месяц больше 12', () => {
    expect(isValidExpiry('13/27')).toBe(false)
  })

  it('отклоняет неверный формат', () => {
    expect(isValidExpiry('1/30')).toBe(false)
  })
})
