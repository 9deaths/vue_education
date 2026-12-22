import { test, expect } from '@playwright/test'
import { registerViaUi, uniqueEmail } from './helpers/auth'

test('успешное оформление заказа с оплатой банковской картой', async ({ page }) => {
  const email = uniqueEmail('checkout')
  await registerViaUi(page, email)
  await expect(page.locator('.header__user')).toContainText(email)

  const cards = page.locator('.card')
  await expect(cards.first()).toBeVisible()

  /** Складываем в корзину два товара. */
  await cards.nth(0).getByRole('button', { name: 'Купить' }).click()
  await cards.nth(1).getByRole('button', { name: 'Купить' }).click()
  await expect(page.locator('.header__count')).toHaveText('2')

  /** Переходим в корзину. */
  await page.locator('.header__cart').click()
  await expect(page.locator('.cart__title')).toHaveText('Корзина')
  await expect(page.locator('.cart__checkout')).toHaveText('Оформить заказ')

  const items = page.locator('.cart__item')
  await expect(items).toHaveCount(2)

  /** Удаляем первый товар полностью. */
  await items.nth(0).locator('.cart__remove').click()
  await expect(items).toHaveCount(1)

  /** Увеличиваем количество оставшегося товара. */
  const remaining = items.first()
  await remaining.locator('.cart__counter-btn').last().click()
  await expect(remaining.locator('.cart__qty')).toHaveValue('2')

  /** Переходим на страницу оплаты. */
  await page.locator('.cart__checkout').click()
  await expect(page.locator('.checkout__title')).toHaveText('Оплата')
  await expect(page.getByRole('button', { name: 'Банковская карта' })).toBeVisible()

  /** Вводим корректные реквизиты карты (срок — текущий месяц). */
  const now = new Date()
  const expiry = `${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getFullYear() % 100).padStart(2, '0')}`
  await page.getByPlaceholder('0000 0000 0000 0000').fill('4111111111111111')
  await page.getByPlaceholder('MM/ГГ').fill(expiry)
  await page.getByPlaceholder('123').fill('123')
  await page.getByPlaceholder('IVAN IVANOV').fill('IVAN IVANOV')
  await page.locator('.card-form__submit').click()

  /** Проверяем страницу успешной оплаты. */
  await expect(page.locator('.success__title')).toHaveText('Заказ успешно оплачен')
  await expect(page.locator('.success__text')).toHaveText('Спасибо за покупку!')
  await expect(page.getByRole('link', { name: 'Вернуться в каталог' })).toBeVisible()

  /** Возвращаемся в каталог — корзина пуста. */
  await page.locator('.success__link').click()
  await expect(page.locator('.header__logo')).toHaveText('Магазин')
  await expect(page.locator('.header__count')).toHaveText('0')
  await expect(cards.first().locator('.card__button')).toBeVisible()
})
