import { ensureAdminSeeded, findUserByEmail, normalizeEmail } from '../../utils/store'
import { toAuthUser } from '../../utils/auth'

/** Проверяет учётные данные и открывает сессию пользователя. */
export default defineEventHandler(async (event) => {
  const body = await readBody<{ email?: string; password?: string }>(event)
  const email = normalizeEmail(String(body?.email ?? ''))
  const password = String(body?.password ?? '')

  if (!email || !password) {
    throw createError({ status: 400, message: 'Введите email и пароль' })
  }

  await ensureAdminSeeded()

  const user = findUserByEmail(email)
  if (!user || !(await verifyPassword(user.passwordHash, password))) {
    throw createError({ status: 401, message: 'Неверный email или пароль' })
  }

  const authUser = toAuthUser(user)
  await setUserSession(event, { user: authUser })
  return authUser
})
