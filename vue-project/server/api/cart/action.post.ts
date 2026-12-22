import { applyCartActionForUser, broadcastCart } from '../../utils/store'
import { sanitizeCartAction } from '../../utils/cartActions'
import { requireAuthUser } from '../../utils/auth'

/** Применяет действие к корзине пользователя и рассылает новое состояние. */
export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  const body = await readBody<{ action?: unknown }>(event)
  const action = sanitizeCartAction(body?.action)

  if (!action) {
    throw createError({ status: 400, message: 'Некорректное действие над корзиной' })
  }

  const items = applyCartActionForUser(user.email, action)
  broadcastCart(user.email, items)
  return items
})
