import type { CartAction } from '../../shared/cart'
import { MAX_CART_QUANTITY, toCartProduct } from '../../shared/cart'
import { findProduct } from './store'

/** Проверяет и нормализует действие корзины, пришедшее от клиента. */
export function sanitizeCartAction(input: unknown): CartAction | null {
  if (!input || typeof input !== 'object') return null

  const raw = input as { actionType?: unknown; product?: unknown; quantity?: unknown }

  if (raw.actionType === 'clear') {
    return { actionType: 'clear' }
  }

  const actionType = raw.actionType
  if (
    actionType !== 'increment' &&
    actionType !== 'decrement' &&
    actionType !== 'setQuantity' &&
    actionType !== 'remove'
  ) {
    return null
  }

  if (!raw.product || typeof raw.product !== 'object') return null
  const productId = (raw.product as { id?: unknown }).id
  if (typeof productId !== 'number' || !Number.isInteger(productId)) return null

  const catalogProduct = findProduct(productId)
  if (!catalogProduct) return null
  const product = toCartProduct(catalogProduct)

  if (actionType === 'setQuantity') {
    const quantity = raw.quantity
    if (typeof quantity !== 'number' || !Number.isFinite(quantity)) return null
    const clamped = Math.min(Math.max(Math.floor(quantity), 0), MAX_CART_QUANTITY)
    return { actionType: 'setQuantity', product, quantity: clamped }
  }

  return { actionType, product }
}
