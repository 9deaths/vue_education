import { test, expect } from '@playwright/test'
import { gotoHydrated, loginViaUi, registerViaUi, uniqueEmail } from './helpers/auth'

test('корзина синхронизируется между вкладками и подтягивается в новом браузере', async ({
  page,
  context,
  browser,
}) => {
  const email = uniqueEmail('sync')
  const password = 'secret123'

  await registerViaUi(page, email, password)
  await expect(page.locator('.header__user')).toContainText(email)

  const first = page
  const second = await context.newPage()

  await gotoHydrated(first, '/')
  await gotoHydrated(second, '/')

  /** Ждём загрузки каталога (товары приходят по GraphQL). */
  await expect(first.locator('.card').first()).toBeVisible()
  await expect(second.locator('.card').first()).toBeVisible()

  /** В первой вкладке добавляем товар в корзину. */
  await first.locator('.card').first().getByRole('button', { name: 'Купить' }).click()
  await expect(first.locator('.header__count')).toHaveText('1')

  /** Во второй вкладке счётчик в шапке обновляется сам через WebSocket. */
  await expect(second.locator('.header__count')).toHaveText('1')

  /** Вторая вкладка тоже может менять корзину. */
  await second.locator('.header__cart').click()
  await expect(second.locator('.cart__item')).toHaveCount(1)
  await second.locator('.cart__counter-btn').last().click()
  await expect(second.locator('.cart__qty')).toHaveValue('2')

  /** Первая (каталог) видит итоговое количество. */
  await expect(first.locator('.card').first().locator('.card__counter-value')).toHaveText('2')
  await expect(first.locator('.header__count')).toHaveText('2')

  /** Новый браузер (новый контекст) после входа получает корзину с сервера. */
  const freshContext = await browser.newContext()
  const freshPage = await freshContext.newPage()
  await loginViaUi(freshPage, email, password)
  await expect(freshPage.locator('.header__user')).toContainText(email)
  await expect(freshPage.locator('.header__count')).toHaveText('2')
  await freshPage.locator('.header__cart').click()
  await expect(freshPage.locator('.cart__item')).toHaveCount(1)
  await expect(freshPage.locator('.cart__qty')).toHaveValue('2')

  /** Удаление во второй вкладке отражается в первой и в новом браузере. */
  await second.locator('.cart__remove').click()
  await expect(second.getByText('Корзина пуста')).toBeVisible()
  await expect(first.locator('.header__count')).toHaveText('0')
  await expect(first.locator('.card').first().locator('.card__button')).toBeVisible()
  await expect(freshPage.getByText('Корзина пуста')).toBeVisible()

  await freshContext.close()
})
