import type { CatalogProduct } from '../../../../shared/product'
import { findProduct, updateProduct } from '../../../utils/store'
import { requireAdmin } from '../../../utils/auth'

/** Обновляет поля товара (доступно только администратору). */
export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id)) {
    throw createError({ status: 400, message: 'Некорректный идентификатор товара' })
  }

  if (!findProduct(id)) {
    throw createError({ status: 404, message: 'Товар не найден' })
  }

  const body = await readBody<Record<string, unknown>>(event)
  const patch: Partial<Omit<CatalogProduct, 'id' | 'image'>> = {}

  if (body.title !== undefined) {
    const title = String(body.title).trim()
    if (!title) {
      throw createError({ status: 400, message: 'Название товара не может быть пустым' })
    }
    patch.title = title
  }

  if (body.price !== undefined) {
    const price = Number(body.price)
    if (!Number.isFinite(price) || price <= 0) {
      throw createError({ status: 400, message: 'Цена должна быть положительным числом' })
    }
    patch.price = Math.round(price)
  }

  if (body.category !== undefined) {
    const category = String(body.category).trim()
    if (!category) {
      throw createError({ status: 400, message: 'Категория не может быть пустой' })
    }
    patch.category = category
  }

  if (body.brand !== undefined) {
    const brand = String(body.brand).trim()
    if (!brand) {
      throw createError({ status: 400, message: 'Бренд не может быть пустым' })
    }
    patch.brand = brand
  }

  if (body.rating !== undefined) {
    const rating = Number(body.rating)
    if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
      throw createError({ status: 400, message: 'Рейтинг должен быть от 0 до 5' })
    }
    patch.rating = rating
  }

  if (body.inStock !== undefined) {
    patch.inStock = Boolean(body.inStock)
  }

  return updateProduct(id, patch)
})
