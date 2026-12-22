<script setup lang="ts">
import { reactive, ref } from 'vue'
import { getSafeRedirect } from '../utils/redirect'

definePageMeta({ middleware: 'guest' })

const route = useRoute()
const session = useUserSession()

const form = reactive({ name: '', email: '', password: '' })
const error = ref<string | null>(null)
const submitting = ref(false)

/** Отправляет форму регистрации. */
async function submit() {
  error.value = null
  if (!form.email.trim() || !form.password) {
    error.value = 'Введите email и пароль'
    return
  }
  if (form.password.length < 6) {
    error.value = 'Пароль должен содержать минимум 6 символов'
    return
  }

  submitting.value = true
  try {
    await $fetch('/api/auth/register', {
      method: 'POST',
      body: { name: form.name, email: form.email, password: form.password },
    })
    await session.fetch()
    await navigateTo(getSafeRedirect(route.query.redirect))
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Не удалось зарегистрироваться')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="auth">
    <el-card class="auth__card" shadow="never">
      <h1 class="auth__title">Регистрация</h1>

      <el-alert
        v-if="error"
        class="auth__alert"
        :title="error"
        type="error"
        :closable="false"
        show-icon
      />

      <el-form label-position="top" @submit.prevent="submit">
        <el-form-item label="Имя">
          <el-input
            v-model="form.name"
            type="text"
            placeholder="Как вас зовут"
            autocomplete="name"
            size="large"
          />
        </el-form-item>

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
            placeholder="Минимум 6 символов"
            autocomplete="new-password"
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
          Зарегистрироваться
        </el-button>
      </el-form>

      <p class="auth__hint">
        Уже есть аккаунт?
        <NuxtLink to="/login" class="auth__link">Войти</NuxtLink>
      </p>
    </el-card>
  </main>
</template>

<style scoped src="./auth.css"></style>
