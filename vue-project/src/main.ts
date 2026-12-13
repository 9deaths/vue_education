import { createApp } from 'vue'
import { createPinia } from 'pinia'

import './assets/styles/main.css'

import App from './App.vue'
import router from './router'
import { useCartStore } from './stores/cart'
import { onCartState } from './api/socket'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

const cartStore = useCartStore(pinia)
onCartState((state) => {
  cartStore.setItems(state)
})

app.mount('#app')
