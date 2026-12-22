import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { AuthUser } from '../../shared/auth'

/** Хранилище текущего пользователя на клиенте. */
export const useAuthStore = defineStore('auth', () => {
  /** Текущий пользователь или null для гостя. */
  const user = ref<AuthUser | null>(null)

  /** Признак того, что пользователь авторизован. */
  const loggedIn = computed(() => user.value !== null)

  /** Признак того, что пользователь является администратором. */
  const isAdmin = computed(() => user.value?.role === 'admin')

  /** Устанавливает текущего пользователя (или сбрасывает его). */
  function setUser(next: AuthUser | null) {
    user.value = next
  }

  return { user, loggedIn, isAdmin, setUser }
})
