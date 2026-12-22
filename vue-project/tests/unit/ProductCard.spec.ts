import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import type { Pinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import ProductCard from '../../app/components/ProductCard.vue'
import { useCartStore } from '../../app/stores/cart'
import { useAuthStore } from '../../app/stores/auth'
import type { CatalogProduct } from '../../shared/product'

const product: CatalogProduct = {
  id: 1,
  title: 'Смартфон Galaxy X',
  price: 49990,
  image: '/img/Galaxy.jpg',
  category: 'Смартфоны',
  brand: 'Samsung',
  rating: 4.5,
  inStock: true,
}

let pinia: Pinia
let cartStore: ReturnType<typeof useCartStore>

beforeEach(() => {
  pinia = createPinia()
  setActivePinia(pinia)
  const authStore = useAuthStore()
  authStore.setUser({ email: 'user@test.ru', name: 'Тест', role: 'user' })
  cartStore = useCartStore()
})

/** Монтирует карточку товара с переопределяемыми пропсами. */
function mountCard(props: { product?: CatalogProduct } = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  })
  return mount(ProductCard, {
    props: { product: props.product ?? product },
    global: { plugins: [pinia, router] },
  })
}

describe('ProductCard', () => {
  it('показывает название товара', () => {
    const wrapper = mountCard()

    expect(wrapper.get('.card__title').text()).toBe(product.title)
  })

  it('показывает цену товара', () => {
    const wrapper = mountCard()

    expect(wrapper.get('.card__price').text()).toBe('49990 ₽')
  })

  it('показывает кнопку «Купить», если товара нет в корзине', () => {
    const wrapper = mountCard()

    expect(wrapper.get('.card__button').text()).toBe('Купить')
  })

  it('не показывает счётчик, если товара нет в корзине', () => {
    const wrapper = mountCard()

    expect(wrapper.find('.card__counter').exists()).toBe(false)
  })

  it('показывает количество, если товар уже в корзине', () => {
    cartStore.increment(product)
    cartStore.increment(product)
    cartStore.increment(product)

    const wrapper = mountCard()

    expect(wrapper.get('.card__counter-value').text()).toBe('3')
  })

  it('не показывает кнопку «Купить», если товар уже в корзине', () => {
    cartStore.increment(product)

    const wrapper = mountCard()

    expect(wrapper.find('.card__button').exists()).toBe(false)
  })

  it('добавляет товар в стор по клику на «Купить»', async () => {
    const wrapper = mountCard()

    await wrapper.get('.card__button').trigger('click')

    expect(cartStore.getQuantity(product)).toBe(1)
  })

  it('показывает количество после добавления по клику на «Купить»', async () => {
    const wrapper = mountCard()

    await wrapper.get('.card__button').trigger('click')

    expect(wrapper.get('.card__counter-value').text()).toBe('1')
  })

  it('уменьшает количество по кнопке «−»', async () => {
    cartStore.increment(product)
    cartStore.increment(product)
    const wrapper = mountCard()

    await wrapper.get('.card__counter-btn').trigger('click')

    expect(cartStore.getQuantity(product)).toBe(1)
  })

  it('увеличивает количество по кнопке «+»', async () => {
    cartStore.increment(product)
    const wrapper = mountCard()

    await wrapper.get('.card__counter-btn:last-of-type').trigger('click')

    expect(cartStore.getQuantity(product)).toBe(2)
  })

  it('показывает «Нет в наличии» для отсутствующего товара', () => {
    const wrapper = mountCard({ product: { ...product, inStock: false } })

    expect(wrapper.get('.card__out').text()).toBe('Нет в наличии')
  })

  it('не показывает кнопку «Купить» для отсутствующего товара', () => {
    const wrapper = mountCard({ product: { ...product, inStock: false } })

    expect(wrapper.find('.card__button').exists()).toBe(false)
  })

  it('не показывает счётчик для отсутствующего товара, даже если он в корзине', () => {
    cartStore.increment(product)

    const wrapper = mountCard({ product: { ...product, inStock: false } })

    expect(wrapper.find('.card__counter').exists()).toBe(false)
  })

  it('показывает «Нет в наличии» приоритетнее счётчика, если товар в корзине', () => {
    cartStore.increment(product)

    const wrapper = mountCard({ product: { ...product, inStock: false } })

    expect(wrapper.get('.card__out').text()).toBe('Нет в наличии')
  })
})
