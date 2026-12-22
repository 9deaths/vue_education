export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  modules: ['@pinia/nuxt', 'nuxt-auth-utils', '@element-plus/nuxt'],

  css: ['~/assets/styles/main.css'],

  elementPlus: {
    importStyle: 'css',
    installMethods: ['ElMessage'],
  },

  devServer: {
    port: 5173,
  },

  nitro: {
    experimental: {
      websocket: true,
    },
  },

  // Учебный проект: секрет по умолчанию для запуска без настройки; в production задайте NUXT_APP_SECRET.
  runtimeConfig: {
    appSecret: process.env.NUXT_APP_SECRET || 'nuxt-shop-study-secret-change-me-0123456789abcdef',
    adminEmail: process.env.NUXT_ADMIN_EMAIL || 'admin@shop.ru',
    adminPassword: process.env.NUXT_ADMIN_PASSWORD || 'admin123',
    adminName: process.env.NUXT_ADMIN_NAME || 'Администратор',
  },

  app: {
    head: {
      title: 'Магазин',
      htmlAttrs: { lang: 'ru' },
      meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
      link: [{ rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }],
    },
  },

  typescript: {
    strict: true,
    typeCheck: false,
  },
})
