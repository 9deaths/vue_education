import { test, expect } from '@playwright/test'
import { gotoHydrated } from './helpers/auth'

test('открывает каталог товаров', async ({ page }) => {
  await page.goto('/')

  await expect(page.locator('.header__logo')).toHaveText('Магазин')
  await expect(page.locator('.card').first()).toBeVisible()
  await expect(page.locator('.card').first().locator('.card__title')).toBeVisible()
})

test('гость при покупке перенаправляется на страницу входа', async ({ page }) => {
  await gotoHydrated(page, '/')
  await expect(page.locator('.card').first()).toBeVisible()

  await page.locator('.card').first().getByRole('button', { name: 'Купить' }).click()

  await expect(page.getByRole('heading', { name: 'Вход' })).toBeVisible()
})

test('гость не может подключиться к WebSocket корзины', async ({ page }) => {
  await gotoHydrated(page, '/')

  const result = await page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        const proto = location.protocol === 'https:' ? 'wss:' : 'ws:'
        const ws = new WebSocket(`${proto}//${location.host}/api/cart/ws`)
        ws.onopen = () => {
          ws.close()
          resolve('open')
        }
        ws.onerror = () => resolve('error')
        ws.onclose = () => resolve('closed')
        setTimeout(() => resolve('timeout'), 3000)
      }),
  )

  expect(result).not.toBe('open')
})
