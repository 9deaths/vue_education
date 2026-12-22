import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { CartAction, CartItem } from '../../shared/cart'
import { applyCartAction, toCartProduct } from '../../shared/cart'
import type { Product } from '../../shared/product'
import { useCartSocket } from '../composables/useCartSocket'

/** Глобальное хранилище корзины. */
export const useCartStore = defineStore('cart', () => {
  const { sendAction } = useCartSocket()

  /** Массив товаров в корзине. */
  const items = ref<CartItem[]>([])

  /** Признак того, что заказ оплачен (для страницы успеха). */
  const paid = ref(false)

  /** Признак того, что начальное состояние корзины с сервера уже загружено. */
  const loaded = ref(false)

  /** Счётчик локальных изменений корзины для отсечения устаревших ответов сервера. */
  const revision = ref(0)

  /** Заменяет содержимое корзины состоянием с сервера. */
  function setItems(next: CartItem[]) {
    items.value = next
  }

  /** Устанавливает признак загрузки корзины. */
  function setLoaded(value: boolean) {
    loaded.value = value
  }

  /** Применяет действие локально и отправляет его на сервер для синхронизации вкладок. */
  function dispatch(action: CartAction) {
    items.value = applyCartAction(items.value, action)
    revision.value += 1
    sendAction(action)
  }

  /** Общее количество единиц товара в корзине. */
  const count = computed(() => items.value.reduce((s, i) => s + i.quantity, 0))

  /** Общая сумма в корзине. */
  const total = computed(() => items.value.reduce((s, i) => s + i.price * i.quantity, 0))

  /** Пуста ли корзина. */
  const isEmpty = computed(() => items.value.length === 0)

  /** Добавляет единицу конкретного товара в корзину. */
  function increment(product: Product) {
    dispatch({ actionType: 'increment', product: toCartProduct(product) })
  }

  /** Убирает единицу конкретного товара из корзины. */
  function decrement(product: Product) {
    dispatch({ actionType: 'decrement', product: toCartProduct(product) })
  }

  /** Устанавливает точное количество товара (0 или меньше — удаляет позицию). */
  function setQuantity(product: Product, quantity: number) {
    dispatch({ actionType: 'setQuantity', product: toCartProduct(product), quantity })
  }

  /** Полностью удаляет товар из корзины. */
  function remove(product: Product) {
    dispatch({ actionType: 'remove', product: toCartProduct(product) })
  }

  /** Очищает корзину. */
  function clear() {
    dispatch({ actionType: 'clear' })
  }

  /** Возвращает количество конкретного товара в корзине. */
  function getQuantity(product: Product) {
    return items.value.find((i) => i.id === product.id)?.quantity ?? 0
  }

  /** Отмечает заказ как оплаченный перед переходом на страницу успеха. */
  function markPaid() {
    paid.value = true
  }

  /** Завершает заказ: очищает корзину, если оплата подтверждена. */
  function completeOrder(): boolean {
    if (!paid.value) {
      return false
    }

    paid.value = false
    clear()
    return true
  }

  return {
    items,
    loaded,
    revision,
    count,
    total,
    isEmpty,
    setItems,
    setLoaded,
    increment,
    decrement,
    setQuantity,
    remove,
    clear,
    getQuantity,
    markPaid,
    completeOrder,
  }
})
