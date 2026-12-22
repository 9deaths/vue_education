<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useCartStore } from '../stores/cart'

definePageMeta({ middleware: 'auth' })

const router = useRouter()
const cartStore = useCartStore()

/** Завершает заказ и очищает корзину на клиенте и сервере. */
onMounted(async () => {
  if (!cartStore.completeOrder()) {
    await router.replace('/')
    return
  }

  try {
    await $fetch('/api/cart/action', {
      method: 'POST',
      body: { action: { actionType: 'clear' } },
    })
  } catch {
    // Корзина уже очищена локально и через WebSocket.
  }
})
</script>

<template>
  <main class="success">
    <h1 class="success__title">Заказ успешно оплачен</h1>
    <p class="success__text">Спасибо за покупку!</p>
    <NuxtLink to="/" class="success__link">Вернуться в каталог</NuxtLink>
  </main>
</template>

<style scoped src="./SuccessPage.css"></style>
