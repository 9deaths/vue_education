import { test as base } from '@playwright/test'
import { clearServerCart } from './cartServer'

/** Фикстура, сбрасывающая общую серверную корзину перед каждым тестом. */
export const test = base.extend<{ cleanCart: void }>({
  cleanCart: [
    async ({}, use) => {
      await clearServerCart()
      await use()
    },
    { auto: true },
  ],
})

export { expect } from '@playwright/test'
