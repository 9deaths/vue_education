<script setup lang="ts">
import { reactive, ref } from 'vue'
import { getSafeRedirect } from '../utils/redirect'

definePageMeta({ middleware: 'guest' })

const route = useRoute()
const session = useUserSession()

const form = reactive({ email: '', password: '' })
const error = ref<string | null>(null)
const submitting = ref(false)

/** Отправляет форму входа. */
async function submit() {
  error.value = null
  if (!form.email.trim() || !form.password) {
    error.value = 'Введите email и пароль'
    return
  }

  submitting.value = true
  try {
    await $fetch('/api/auth/login', {
      method: 'POST',
      body: { email: form.email, password: form.password },
    })
    await session.fetch()
    await navigateTo(getSafeRedirect(route.query.redirect))
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Не удалось войти')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="auth">
    <el-card class="auth__card" shadow="never">
      <h1 class="auth__title">Вход</h1>

      <el-alert
        v-if="error"
        class="auth__alert"
        :title="error"
        type="error"
        :closable="false"
        show-icon
      />

      <el-form label-position="top" @submit.prevent="submit">
        <el-form-item label="Email">
          <el-input
            v-model="form.email"
            type="email"
            placeholder="user@example.com"
            autocomplete="email"
            size="large"
          />
        </el-form-item>

        <el-form-item label="Пароль">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="••••••"
            autocomplete="current-password"
            show-password
            size="large"
          />
        </el-form-item>

        <el-button
          class="auth__submit"
          type="primary"
          native-type="submit"
          size="large"
          :loading="submitting"
        >
          Войти
        </el-button>
      </el-form>

      <p class="auth__hint">
        Нет аккаунта?
        <NuxtLink to="/register" class="auth__link">Зарегистрироваться</NuxtLink>
      </p>
      <p class="auth__hint auth__hint--muted">
        Администратор: <code>admin@shop.ru</code> / <code>admin123</code>
      </p>
    </el-card>
  </main>
</template>

<style scoped src="./auth.css"></style>
