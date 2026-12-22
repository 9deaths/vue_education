import { watch } from 'vue'
import { useAuthStore } from '../stores/auth'

/** Синхронизирует сессию nuxt-auth-utils с клиентским хранилищем пользователя. */
export default defineNuxtPlugin(() => {
  const session = useUserSession()
  const authStore = useAuthStore()

  watch(
    [() => session.user.value, () => session.loggedIn.value],
    () => {
      authStore.setUser(session.user.value ?? null)
    },
    { immediate: true },
  )
})
