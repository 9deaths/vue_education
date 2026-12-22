/** Пускает в админку только администратора. */
export default defineNuxtRouteMiddleware(async (to) => {
  const { user, loggedIn, ready, fetch } = useUserSession()
  if (!ready.value) {
    await fetch()
  }
  if (!loggedIn.value) {
    return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
  }
  if (user.value?.role !== 'admin') {
    return navigateTo('/')
  }
})
