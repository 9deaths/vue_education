<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useCartStore } from '../stores/cart'
import { useAuthStore } from '../stores/auth'
import type { CatalogProduct } from '../../shared/product'

/** Параметры компонента товара. */
const props = defineProps<{ product: CatalogProduct }>()

const cartStore = useCartStore()
const authStore = useAuthStore()
const router = useRouter()

/** Количество конкретного товара в корзине на данный момент. */
const quantity = computed(() => cartStore.getQuantity(props.product))

/** Добавляет товар в корзину или предлагает войти для гостя. */
function increment() {
  if (!authStore.loggedIn) {
    router.push({ path: '/login', query: { redirect: '/' } })
    return
  }
  cartStore.increment(props.product)
}
</script>

<template>
  <div class="card">
    <img class="card__image" :src="product.image" :alt="product.title" />
    <div class="card__body">
      <h3 class="card__title">{{ product.title }}</h3>
      <p class="card__meta">{{ product.brand }} · {{ product.category }}</p>
      <p class="card__price">{{ product.price }} ₽</p>
      <p class="card__rating">★ {{ product.rating }}</p>

      <div v-if="!product.inStock" class="card__out">Нет в наличии</div>

      <div v-else-if="quantity === 0" class="card__actions">
        <button class="card__button" @click="increment">Купить</button>
      </div>

      <div v-else class="card__counter">
        <button class="card__counter-btn" @click="cartStore.decrement(product)">−</button>
        <span class="card__counter-value">{{ quantity }}</span>
        <button class="card__counter-btn" @click="increment">+</button>
      </div>
    </div>
  </div>
</template>

<style scoped src="./ProductCard.css"></style>
