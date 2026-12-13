import type { Product } from './product'

/** Товар в корзине — минимальный снимок полей, нужных для отображения. */
export interface CartItem extends Product {
  quantity: number
}

/** Действия над корзиной, синхронизируемые между вкладками. */
export type CartAction =
  | { actionType: 'increment'; product: Product }
  | { actionType: 'decrement'; product: Product }
  | { actionType: 'setQuantity'; product: Product; quantity: number }
  | { actionType: 'remove'; product: Product }
  | { actionType: 'clear' }

/** События, которые сервер отправляет клиентам. */
export interface ServerToClientEvents {
  'cart:state': (items: CartItem[]) => void
}

/** События, которые клиенты отправляют серверу. */
export interface ClientToServerEvents {
  'cart:action': (action: CartAction) => void
}

/** Оставляет только поля товара, которые хранит корзина. */
export function toCartProduct({ id, title, price, image }: Product): Product {
  return { id, title, price, image }
}

/** Применяет действие к корзине и возвращает новое состояние. */
export function applyCartAction(items: CartItem[], action: CartAction): CartItem[] {
  if (action.actionType === 'clear') {
    return []
  }

  const product = 'product' in action ? action.product : undefined
  if (!product) {
    return items
  }

  switch (action.actionType) {
    case 'increment': {
      const exists = items.some((i) => i.id === product.id)
      return exists
        ? items.map((i) => (i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i))
        : [...items, { ...product, quantity: 1 }]
    }
    case 'decrement': {
      const item = items.find((i) => i.id === product.id)
      if (!item) return items
      return item.quantity > 1
        ? items.map((i) => (i.id === product.id ? { ...i, quantity: i.quantity - 1 } : i))
        : items.filter((i) => i.id !== product.id)
    }
    case 'setQuantity': {
      const value = Math.floor(action.quantity)
      if (!Number.isFinite(value) || value <= 0) {
        return items.filter((i) => i.id !== product.id)
      }
      return items.map((i) => (i.id === product.id ? { ...i, quantity: value } : i))
    }
    case 'remove':
      return items.filter((i) => i.id !== product.id)
    default:
      return items
  }
}
