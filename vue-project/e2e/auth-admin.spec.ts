import { test, expect } from '@playwright/test'
import { gotoHydrated, loginViaUi, registerViaUi, uniqueEmail } from './helpers/auth'

test('обычный пользователь не имеет доступа к админке и её API', async ({ page }) => {
  const email = uniqueEmail('plain')
  await registerViaUi(page, email)
  await expect(page.locator('.header__user')).toContainText(email)

  await expect(page.locator('.header__admin')).toHaveCount(0)

  /** Авторизованный пользователь не попадает на страницу входа. */
  await gotoHydrated(page, '/login')
  await expect(page.locator('.header__user')).toContainText(email)

  /** Маршрут админки недоступен. */
  await gotoHydrated(page, '/admin')
  await expect(page.locator('.header__logo')).toHaveText('Магазин')
  await expect(page.locator('.admin')).toHaveCount(0)

  /** Backend отклоняет запросы обычного пользователя. */
  const listResponse = await page.request.get('/api/admin/products')
  expect(listResponse.status()).toBe(403)

  const patchResponse = await page.request.patch('/api/admin/products/1', {
    data: { title: 'Недоступно', price: 1 },
  })
  expect(patchResponse.status()).toBe(403)

  /** Выход из учётной записи. */
  await page.locator('.header__logout').click()
  await expect(page.locator('.header__login')).toBeVisible()
  await expect(page.locator('.header__user')).toHaveCount(0)
})

test('администратор может менять название и цену товара через админку', async ({ page }) => {
  await loginViaUi(page, 'admin@shop.ru', 'admin123')
  await expect(page.locator('.header__user')).toContainText('admin@shop.ru')
  await expect(page.locator('.header__admin')).toBeVisible()

  await page.locator('.header__admin').click()
  await expect(page.locator('.admin__title')).toHaveText('Админка — товары')

  const firstRow = page.locator('.el-table__body tr').first()
  await expect(firstRow).toBeVisible()

  const titleInput = firstRow.locator('td').nth(1).locator('input')
  const priceInput = firstRow.locator('td').nth(2).locator('input')

  const originalTitle = await titleInput.inputValue()
  const originalPrice = await priceInput.inputValue()

  const newTitle = `Товар из админки ${Date.now()}`
  const newPrice = '12345'

  await titleInput.fill(newTitle)
  await priceInput.fill(newPrice)
  await priceInput.press('Tab')
  await firstRow.getByRole('button', { name: 'Сохранить' }).click()

  await expect(page.locator('.el-message--success')).toBeVisible()

  /** Изменения видны в каталоге (GraphQL). */
  await gotoHydrated(page, '/')
  const firstCard = page.locator('.card').first()
  await expect(firstCard.locator('.card__title')).toHaveText(newTitle)
  await expect(firstCard.locator('.card__price')).toHaveText('12345 ₽')

  /** Возвращаем исходные значения товара. */
  const restore = await page.request.patch('/api/admin/products/1', {
    data: { title: originalTitle, price: Number(originalPrice) },
  })
  expect(restore.ok()).toBe(true)
})
