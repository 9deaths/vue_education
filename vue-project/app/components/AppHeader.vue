<script setup lang="ts">
import { useCartStore } from '../stores/cart'
import { useAuthStore } from '../stores/auth'

const cartStore = useCartStore()
const authStore = useAuthStore()
const session = useUserSession()
const router = useRouter()

/** Выходит из учётной записи и очищает клиентское состояние. */
async function logout() {
  try {
    await $fetch('/api/auth/logout', { method: 'POST' })
  } catch {
    // Игнорируем ошибку сети при выходе.
  }
  await session.fetch()
  await router.push('/')
}
</script>

<template>
  <header class="header">
    <div class="header__brand">
      <NuxtLink to="/" class="header__logo-wrap">
        <span class="header__logo">Магазин</span>
        <span class="header__tooltip">Вернуться на главную</span>
      </NuxtLink>

      <NuxtLink to="/" class="header__catalog">
        <span class="header__catalog-title">Каталог</span>
        <span class="header__catalog-arrow" aria-hidden="true"></span>
      </NuxtLink>
    </div>

    <NuxtLink to="/cart" class="header__cart">
      <span class="header__icon">🛒</span>
      <span class="header__count">{{ cartStore.count }}</span>
      <span class="header__total">{{ cartStore.total }} ₽</span>
    </NuxtLink>

    <nav class="header__auth">
      <template v-if="authStore.loggedIn">
        <NuxtLink v-if="authStore.isAdmin" to="/admin" class="header__link header__admin">
          Админка
        </NuxtLink>
        <span class="header__user">{{ authStore.user?.email }}</span>
        <button type="button" class="header__logout" @click="logout">Выйти</button>
      </template>
      <template v-else>
        <NuxtLink to="/login" class="header__link header__login">Войти</NuxtLink>
        <NuxtLink to="/register" class="header__link header__register">Регистрация</NuxtLink>
      </template>
    </nav>
  </header>
</template>

<style scoped src="./AppHeader.css"></style>
