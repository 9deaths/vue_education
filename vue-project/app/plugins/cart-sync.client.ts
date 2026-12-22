import { watch } from 'vue'
import type { CartItem } from '../../shared/cart'
import { useCartStore } from '../stores/cart'
import { useCartSocket } from '../composables/useCartSocket'

/** Загружает корзину с сервера и подключает WebSocket-синхронизацию вкладок. */
export default defineNuxtPlugin(() => {
  const session = useUserSession()
  const cartStore = useCartStore()
  const { connect, disconnect } = useCartSocket()
  let syncToken = 0
  let stateVersion = 0
  let refreshSeq = 0
  let unauthorizedInFlight = false

  /** Запрашивает актуальное состояние корзины, если оно не устарело за время запроса. */
  async function refreshFromServer(token: number) {
    const requestId = ++refreshSeq
    const startRevision = cartStore.revision
    const startStateVersion = stateVersion
    try {
      const items = await $fetch<CartItem[]>('/api/cart')
      if (
        requestId !== refreshSeq ||
        token !== syncToken ||
        cartStore.revision !== startRevision ||
        stateVersion !== startStateVersion
      ) {
        return
      }
      cartStore.setItems(items)
      cartStore.setLoaded(true)
    } catch {
      // Если REST недоступен, остаёмся с текущим состоянием.
    }
  }

  /** Проверяет сессию при отказе WebSocket в авторизации. */
  async function handleUnauthorized(token: number) {
    if (token !== syncToken || unauthorizedInFlight) return
    unauthorizedInFlight = true
    try {
      await session.fetch()
    } finally {
      unauthorizedInFlight = false
    }
  }

  /** Синхронизирует корзину при входе, выходе или смене пользователя. */
  async function syncForSession() {
    const token = ++syncToken

    if (!session.loggedIn.value) {
      disconnect()
      cartStore.setItems([])
      cartStore.setLoaded(true)
      return
    }

    disconnect()
    cartStore.setLoaded(false)
    const startRevision = cartStore.revision
    let stateReceived = false

    connect(
      (items) => {
        if (token !== syncToken) return
        stateReceived = true
        stateVersion += 1
        cartStore.setItems(items)
        cartStore.setLoaded(true)
      },
      {
        onError: () => {
          void refreshFromServer(token)
        },
        onUnauthorized: () => {
          void handleUnauthorized(token)
        },
      },
    )

    try {
      const items = await $fetch<CartItem[]>('/api/cart')
      if (token !== syncToken || stateReceived || cartStore.revision !== startRevision) return
      cartStore.setItems(items)
    } catch {
      // Если REST недоступен, состояние корзины придёт через WebSocket.
    } finally {
      if (token === syncToken && !stateReceived) {
        cartStore.setLoaded(true)
      }
    }
  }

  watch(
    () => session.user.value?.email ?? null,
    () => {
      void syncForSession()
    },
    { immediate: true },
  )
})
