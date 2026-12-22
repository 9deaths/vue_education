import { describe, it, expect } from 'vitest'
import { sanitizeCartAction } from '../../server/utils/cartActions'
import { MAX_CART_QUANTITY } from '../../shared/cart'

const canonicalProduct = {
  id: 1,
  title: 'Смартфон Galaxy X',
  price: 49990,
  image: '/img/Galaxy.jpg',
}

describe('sanitizeCartAction', () => {
  it('принимает действие clear', () => {
    expect(sanitizeCartAction({ actionType: 'clear' })).toEqual({ actionType: 'clear' })
  })

  it('подменяет товар каноническим из каталога и отбрасывает лишние поля', () => {
    const result = sanitizeCartAction({
      actionType: 'increment',
      product: { id: 1, title: 'Подмена', price: 1, image: '/x.jpg', extra: 'bad' },
    })

    expect(result).toEqual({ actionType: 'increment', product: canonicalProduct })
  })

  it('отклоняет товар, которого нет в каталоге', () => {
    expect(
      sanitizeCartAction({ actionType: 'increment', product: { id: 9999 } }),
    ).toBeNull()
  })

  it('отклоняет неизвестный тип действия', () => {
    expect(
      sanitizeCartAction({ actionType: 'dropAll', product: { id: 1 } }),
    ).toBeNull()
  })

  it('отклоняет некорректный ввод', () => {
    expect(sanitizeCartAction(null)).toBeNull()
    expect(sanitizeCartAction('increment')).toBeNull()
    expect(sanitizeCartAction({})).toBeNull()
    expect(sanitizeCartAction({ actionType: 'increment' })).toBeNull()
    expect(sanitizeCartAction({ actionType: 'increment', product: { id: 'abc' } })).toBeNull()
    expect(sanitizeCartAction({ actionType: 'increment', product: { id: '1' } })).toBeNull()
    expect(sanitizeCartAction({ actionType: 'increment', product: { id: true } })).toBeNull()
  })

  it('ограничивает количество максимальным значением', () => {
    expect(
      sanitizeCartAction({
        actionType: 'setQuantity',
        product: { id: 1 },
        quantity: MAX_CART_QUANTITY + 100,
      }),
    ).toEqual({
      actionType: 'setQuantity',
      product: canonicalProduct,
      quantity: MAX_CART_QUANTITY,
    })
  })

  it('округляет количество вниз и допускает ноль', () => {
    expect(
      sanitizeCartAction({ actionType: 'setQuantity', product: { id: 1 }, quantity: 4.9 }),
    ).toEqual({ actionType: 'setQuantity', product: canonicalProduct, quantity: 4 })
    expect(
      sanitizeCartAction({ actionType: 'setQuantity', product: { id: 1 }, quantity: 0 }),
    ).toEqual({ actionType: 'setQuantity', product: canonicalProduct, quantity: 0 })
  })

  it('отклоняет нечисловое количество', () => {
    expect(
      sanitizeCartAction({ actionType: 'setQuantity', product: { id: 1 }, quantity: 'много' }),
    ).toBeNull()
    expect(
      sanitizeCartAction({ actionType: 'setQuantity', product: { id: 1 }, quantity: '5' }),
    ).toBeNull()
    expect(
      sanitizeCartAction({ actionType: 'setQuantity', product: { id: 1 }, quantity: null }),
    ).toBeNull()
    expect(
      sanitizeCartAction({ actionType: 'setQuantity', product: { id: 1 } }),
    ).toBeNull()
    expect(
      sanitizeCartAction({ actionType: 'setQuantity', product: { id: 1 }, quantity: Number.NaN }),
    ).toBeNull()
    expect(
      sanitizeCartAction({
        actionType: 'setQuantity',
        product: { id: 1 },
        quantity: Number.POSITIVE_INFINITY,
      }),
    ).toBeNull()
  })
})
