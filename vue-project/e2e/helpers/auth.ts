import type { Page } from '@playwright/test'

/** Открывает страницу и ждёт завершения гидратации Nuxt-приложения. */
export async function gotoHydrated(page: Page, path = '/') {
  await page.goto(path)
  await page.waitForFunction(() => {
    const root = document.querySelector('#__nuxt') as (HTMLElement & { __vue_app__?: unknown }) | null
    return Boolean(root?.__vue_app__)
  })
}

/** Генерирует уникальный email для тестового пользователя. */
export function uniqueEmail(prefix = 'user'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.ru`
}

/** Регистрирует пользователя через форму регистрации. */
export async function registerViaUi(
  page: Page,
  email: string,
  password = 'secret123',
  name = 'Тестовый пользователь',
) {
  await gotoHydrated(page, '/register')
  await page.getByPlaceholder('Как вас зовут').fill(name)
  await page.getByPlaceholder('user@example.com').fill(email)
  await page.getByPlaceholder('Минимум 6 символов').fill(password)
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click()
}

/** Входит через форму входа. */
export async function loginViaUi(page: Page, email: string, password: string) {
  await gotoHydrated(page, '/login')
  await page.getByPlaceholder('user@example.com').fill(email)
  await page.getByPlaceholder('••••••').fill(password)
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
}
