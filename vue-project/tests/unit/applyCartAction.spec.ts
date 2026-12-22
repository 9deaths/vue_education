import { describe, it, expect } from 'vitest'
import {
  applyCartAction,
  MAX_CART_QUANTITY,
  type CartItem,
  type CartAction,
} from '../../shared/cart'
import type { Product } from '../../shared/product'

const product: Product = { id: 1, title: 'Товар', price: 100, image: '/p.jpg' }
const other: Product = { id: 2, title: 'Другой', price: 200, image: '/o.jpg' }

/** Создаёт позицию корзины. */
const item = (p: Product, quantity = 1): CartItem => ({ ...p, quantity })

describe('applyCartAction', () => {
  describe('increment', () => {
    it('добавляет новый товар', () => {
      expect(applyCartAction([], { actionType: 'increment', product })).toEqual([item(product)])
    })

    it('увеличивает количество существующего товара', () => {
      const result = applyCartAction([item(product)], { actionType: 'increment', product })

      expect(result).toEqual([item(product, 2)])
    })

    it('не превышает максимальное количество', () => {
      const result = applyCartAction([item(product, MAX_CART_QUANTITY)], {
        actionType: 'increment',
        product,
      })

      expect(result[0]?.quantity).toBe(MAX_CART_QUANTITY)
    })
  })

  describe('decrement', () => {
    it('уменьшает количество больше единицы', () => {
      const result = applyCartAction([item(product, 3)], { actionType: 'decrement', product })

      expect(result).toEqual([item(product, 2)])
    })

    it('удаляет позицию при количестве 1', () => {
      const result = applyCartAction([item(product)], { actionType: 'decrement', product })

      expect(result).toEqual([])
    })

    it('ничего не делает для отсутствующего товара', () => {
      const items = [item(other)]

      expect(applyCartAction(items, { actionType: 'decrement', product })).toEqual(items)
    })
  })

  describe('setQuantity', () => {
    it('задаёт точное количество', () => {
      const result = applyCartAction([item(product)], {
        actionType: 'setQuantity',
        product,
        quantity: 5,
      })

      expect(result).toEqual([item(product, 5)])
    })

    it('удаляет позицию при нуле', () => {
      const result = applyCartAction([item(product)], {
        actionType: 'setQuantity',
        product,
        quantity: 0,
      })

      expect(result).toEqual([])
    })

    it('удаляет позицию при отрицательном значении', () => {
      const result = applyCartAction([item(product)], {
        actionType: 'setQuantity',
        product,
        quantity: -1,
      })

      expect(result).toEqual([])
    })

    it('не добавляет отсутствующий товар', () => {
      expect(applyCartAction([], { actionType: 'setQuantity', product, quantity: 5 })).toEqual([])
    })

    it('ограничивает количество максимальным значением', () => {
      const result = applyCartAction([item(product)], {
        actionType: 'setQuantity',
        product,
        quantity: MAX_CART_QUANTITY + 10,
      })

      expect(result[0]?.quantity).toBe(MAX_CART_QUANTITY)
    })
  })

  describe('remove', () => {
    it('удаляет указанный товар и оставляет остальные', () => {
      const result = applyCartAction([item(product), item(other)], {
        actionType: 'remove',
        product,
      })

      expect(result).toEqual([item(other)])
    })
  })

  describe('clear', () => {
    it('очищает корзину', () => {
      expect(applyCartAction([item(product), item(other)], { actionType: 'clear' })).toEqual([])
    })
  })

  describe('некорректное действие', () => {
    it('не меняет корзину, если действие без product', () => {
      const items = [item(product)]
      const action = { actionType: 'increment' } as unknown as CartAction

      expect(applyCartAction(items, action)).toEqual(items)
    })

    it('не меняет корзину при неизвестном actionType', () => {
      const items = [item(product)]
      const action = { actionType: 'unknown', product } as unknown as CartAction

      expect(applyCartAction(items, action)).toEqual(items)
    })
  })

  it('не мутирует исходный массив и позиции', () => {
    const items = [item(product, 2)]
    const snapshot = structuredClone(items)

    applyCartAction(items, { actionType: 'increment', product })
    applyCartAction(items, { actionType: 'decrement', product })
    applyCartAction(items, { actionType: 'setQuantity', product, quantity: 9 })
    applyCartAction(items, { actionType: 'remove', product })

    expect(items).toEqual(snapshot)
  })
})
