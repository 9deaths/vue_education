import { describe, it, expect } from 'vitest'
import { getSafeRedirect } from '../../app/utils/redirect'

describe('getSafeRedirect', () => {
  it('возвращает внутренний путь с query и hash', () => {
    expect(getSafeRedirect('/cart')).toBe('/cart')
    expect(getSafeRedirect('/checkout?step=2#pay')).toBe('/checkout?step=2#pay')
  })

  it('отклоняет внешние ссылки и протокол-относительные пути', () => {
    expect(getSafeRedirect('https://evil.example')).toBe('/')
    expect(getSafeRedirect('//evil.example')).toBe('/')
    expect(getSafeRedirect('javascript:alert(1)')).toBe('/')
  })

  it('отклоняет обратные слеши и управляющие символы', () => {
    expect(getSafeRedirect('/\\evil.example')).toBe('/')
    expect(getSafeRedirect('/\t/evil.example')).toBe('/')
    expect(getSafeRedirect('/\n/evil.example')).toBe('/')
  })

  it('возвращает корень для нестроковых значений', () => {
    expect(getSafeRedirect(undefined)).toBe('/')
    expect(getSafeRedirect(['/cart'])).toBe('/')
    expect(getSafeRedirect(42)).toBe('/')
  })
})
