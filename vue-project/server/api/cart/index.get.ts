import { getCart } from '../../utils/store'
import { requireAuthUser } from '../../utils/auth'

/** Возвращает корзину текущего пользователя. */
export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  return getCart(user.email)
})
