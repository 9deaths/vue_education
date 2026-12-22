import { getProducts } from '../../../utils/store'
import { requireAdmin } from '../../../utils/auth'

/** Возвращает список товаров для администратора. */
export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  return getProducts()
})
