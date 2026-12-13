import { test, expect } from './helpers/fixtures'

test('корзина синхронизируется между вкладками через WebSocket', async ({ context }) => {
  const first = await context.newPage()
  const second = await context.newPage()

  await first.goto('/')
  await second.goto('/')

  /** Ждём загрузки каталога (товары приходят по GraphQL). */
  await expect(first.locator('.card').first()).toBeVisible()
  await expect(second.locator('.card').first()).toBeVisible()

  /** В первой вкладке добавляем товар в корзину. */
  await first.locator('.card').first().getByRole('button', { name: 'Купить' }).click()
  await expect(first.locator('.header__count')).toHaveText('1')

  /** Во второй вкладке счётчик в шапке обновляется сам. */
  await expect(second.locator('.header__count')).toHaveText('1')

  /** Вторая вкладка тоже может менять корзину. */
  await second.locator('.header__cart').click()
  await expect(second.locator('.cart__item')).toHaveCount(1)
  await second.locator('.cart__counter-btn').last().click()
  await expect(second.locator('.cart__qty')).toHaveValue('2')

  /** Первая (каталог) видит итоговое количество. */
  await expect(first.locator('.card').first().locator('.card__counter-value')).toHaveText('2')
  await expect(first.locator('.header__count')).toHaveText('2')

  /** Удаление во второй вкладке отражается в первой. */
  await second.locator('.cart__remove').click()
  await expect(second.getByText('Корзина пуста')).toBeVisible()
  await expect(first.locator('.header__count')).toHaveText('0')
  await expect(first.locator('.card').first().locator('.card__button')).toBeVisible()
})
