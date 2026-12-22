import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useCartStore } from '../../app/stores/cart'

const product = { id: 1, title: 'Тестовый товар', price: 100, image: '/img/test.jpg' }
const secondProduct = { id: 2, title: 'Второй товар', price: 250, image: '/img/test2.jpg' }

describe('cart store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  describe('increment', () => {
    it('добавляет товар в корзину', () => {
      const cartStore = useCartStore()
      cartStore.increment(product)

      expect(cartStore.getQuantity(product)).toBe(1)
    })

    it('увеличивает количество уже добавленного товара', () => {
      const cartStore = useCartStore()
      cartStore.increment(product)
      cartStore.increment(product)

      expect(cartStore.getQuantity(product)).toBe(2)
    })
  })

  describe('decrement', () => {
    it('уменьшает количество на единицу', () => {
      const cartStore = useCartStore()
      cartStore.increment(product)
      cartStore.increment(product)
      cartStore.decrement(product)

      expect(cartStore.getQuantity(product)).toBe(1)
    })

    it('удаляет позицию при количестве 1', () => {
      const cartStore = useCartStore()
      cartStore.increment(product)
      cartStore.decrement(product)

      expect(cartStore.getQuantity(product)).toBe(0)
    })

    it('ничего не делает для отсутствующего товара', () => {
      const cartStore = useCartStore()
      cartStore.decrement(product)

      expect(cartStore.isEmpty).toBe(true)
    })
  })

  describe('setQuantity', () => {
    it('задаёт точное количество', () => {
      const cartStore = useCartStore()
      cartStore.increment(product)
      cartStore.setQuantity(product, 5)

      expect(cartStore.getQuantity(product)).toBe(5)
    })

    it('удаляет позицию при значении 0 или меньше', () => {
      const cartStore = useCartStore()
      cartStore.increment(product)
      cartStore.setQuantity(product, 0)

      expect(cartStore.getQuantity(product)).toBe(0)
    })

    it('не добавляет товар, если его нет в корзине', () => {
      const cartStore = useCartStore()
      cartStore.setQuantity(product, 5)

      expect(cartStore.isEmpty).toBe(true)
    })

    it('ничего не делает при нуле на пустом сторе', () => {
      const cartStore = useCartStore()
      cartStore.setQuantity(product, 0)

      expect(cartStore.isEmpty).toBe(true)
    })
  })

  describe('remove', () => {
    it('удаляет товар из корзины', () => {
      const cartStore = useCartStore()
      cartStore.increment(product)
      cartStore.remove(product)

      expect(cartStore.getQuantity(product)).toBe(0)
    })

    it('оставляет остальные товары', () => {
      const cartStore = useCartStore()
      cartStore.increment(product)
      cartStore.increment(secondProduct)
      cartStore.remove(product)

      expect(cartStore.getQuantity(secondProduct)).toBe(1)
    })
  })

  describe('clear', () => {
    it('очищает корзину', () => {
      const cartStore = useCartStore()
      cartStore.increment(product)
      cartStore.clear()

      expect(cartStore.isEmpty).toBe(true)
    })
  })

  describe('getQuantity', () => {
    it('возвращает 0 для отсутствующего товара', () => {
      const cartStore = useCartStore()

      expect(cartStore.getQuantity(product)).toBe(0)
    })

    it('возвращает количество добавленного товара', () => {
      const cartStore = useCartStore()
      cartStore.increment(product)
      cartStore.increment(product)

      expect(cartStore.getQuantity(product)).toBe(2)
    })
  })

  describe('completeOrder', () => {
    it('возвращает false, если заказ не оплачен', () => {
      const cartStore = useCartStore()

      expect(cartStore.completeOrder()).toBe(false)
    })

    it('не очищает корзину, если заказ не оплачен', () => {
      const cartStore = useCartStore()
      cartStore.increment(product)

      cartStore.completeOrder()

      expect(cartStore.getQuantity(product)).toBe(1)
    })

    it('возвращает true после оплаты', () => {
      const cartStore = useCartStore()
      cartStore.markPaid()

      expect(cartStore.completeOrder()).toBe(true)
    })

    it('очищает корзину после оплаты', () => {
      const cartStore = useCartStore()
      cartStore.increment(product)
      cartStore.markPaid()

      cartStore.completeOrder()

      expect(cartStore.isEmpty).toBe(true)
    })
  })

  describe('revision', () => {
    it('увеличивается при изменении корзины', () => {
      const cartStore = useCartStore()

      expect(cartStore.revision).toBe(0)
      cartStore.increment(product)
      expect(cartStore.revision).toBe(1)
    })
  })

  describe('count', () => {
    it('считает количество по одному товару', () => {
      const cartStore = useCartStore()
      cartStore.increment(product)
      cartStore.increment(product)

      expect(cartStore.count).toBe(2)
    })

    it('считает количество по нескольким товарам', () => {
      const cartStore = useCartStore()
      cartStore.increment(product)
      cartStore.increment(product)
      cartStore.increment(secondProduct)
      cartStore.setQuantity(secondProduct, 3)

      expect(cartStore.count).toBe(5)
    })
  })

  describe('total', () => {
    it('считает сумму по одному товару', () => {
      const cartStore = useCartStore()
      cartStore.increment(product)
      cartStore.increment(product)

      expect(cartStore.total).toBe(200)
    })

    it('считает сумму по нескольким товарам', () => {
      const cartStore = useCartStore()
      cartStore.increment(product)
      cartStore.increment(product)
      cartStore.increment(secondProduct)
      cartStore.setQuantity(secondProduct, 3)

      expect(cartStore.total).toBe(200 + 250 * 3)
    })
  })
})
