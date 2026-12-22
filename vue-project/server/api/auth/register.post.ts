import { createUser, ensureAdminSeeded, findUserByEmail, normalizeEmail } from '../../utils/store'
import { toAuthUser } from '../../utils/auth'

/** Регистрирует нового пользователя и открывает сессию. */
export default defineEventHandler(async (event) => {
  const body = await readBody<{ email?: string; password?: string; name?: string }>(event)
  const email = normalizeEmail(String(body?.email ?? ''))
  const password = String(body?.password ?? '')
  const name = String(body?.name ?? '').trim() || email.split('@')[0] || 'Пользователь'

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw createError({ status: 400, message: 'Некорректный email' })
  }
  if (password.length < 6) {
    throw createError({ status: 400, message: 'Пароль должен содержать минимум 6 символов' })
  }

  await ensureAdminSeeded()

  if (findUserByEmail(email)) {
    throw createError({ status: 409, message: 'Пользователь с таким email уже зарегистрирован' })
  }

  const passwordHash = await hashPassword(password)
  const user = createUser({ email, name, passwordHash })
  const authUser = toAuthUser(user)

  await setUserSession(event, { user: authUser })
  return authUser
})
