/** Завершает текущую сессию пользователя. */
export default defineEventHandler(async (event) => {
  await clearUserSession(event)
  return { ok: true }
})
