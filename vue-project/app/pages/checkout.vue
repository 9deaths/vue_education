<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import CardPaymentForm from '../components/CardPaymentForm.vue'
import { useCartStore } from '../stores/cart'

definePageMeta({ middleware: 'auth' })

/** Способы оплаты заказа. */
enum PaymentMethod {
  Card = 'card',
  Account = 'account',
}

const router = useRouter()
const cartStore = useCartStore()

/** Активный способ оплаты. */
const method = ref<PaymentMethod>(PaymentMethod.Card)

/** Возвращает в корзину, если она пуста после загрузки. */
watch(
  () => [cartStore.loaded, cartStore.isEmpty] as const,
  ([loaded, isEmpty]) => {
    if (loaded && isEmpty) {
      router.replace('/cart')
    }
  },
  { immediate: true },
)

/** Отмечает оплату и переходит на страницу успеха. */
function goToSuccess() {
  cartStore.markPaid()
  router.push('/success')
}
</script>

<template>
  <main class="checkout">
    <h1 class="checkout__title">Оплата</h1>

    <div class="checkout__methods">
      <button
        class="checkout__tab"
        :class="{ 'checkout__tab--active': method === PaymentMethod.Card }"
        type="button"
        @click="method = PaymentMethod.Card"
      >
        Банковская карта
      </button>
      <button
        class="checkout__tab"
        :class="{ 'checkout__tab--active': method === PaymentMethod.Account }"
        type="button"
        @click="method = PaymentMethod.Account"
      >
        Внутренний счёт
      </button>
    </div>

    <CardPaymentForm v-if="method === PaymentMethod.Card" @paid="goToSuccess" />

    <section v-else class="checkout__account">
      <p class="checkout__account-text">Оплата с внутреннего счёта приложения.</p>
      <button class="checkout__pay" type="button" @click="goToSuccess">Оплатить со счёта</button>
    </section>
  </main>
</template>

<style scoped src="./CheckoutPage.css"></style>
