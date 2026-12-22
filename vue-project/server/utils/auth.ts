import type { AuthUser } from '../../shared/auth'
import type { StoredUser } from './store'

/** Событие запроса или WebSocket, для которого читается сессия. */
type AuthEvent = Parameters<typeof requireUserSession>[0]

/** Преобразует сохранённого пользователя в данные сессии. */
export function toAuthUser(user: StoredUser): AuthUser {
  return { email: user.email, name: user.name, role: user.role }
}

/** Требует авторизованного пользователя. */
export async function requireAuthUser(event: AuthEvent): Promise<AuthUser> {
  const session = await requireUserSession(event)
  return session.user
}

/** Требует администратора и возвращает 403 для обычных пользователей. */
export async function requireAdmin(event: AuthEvent): Promise<AuthUser> {
  const session = await requireUserSession(event)
  if (session.user.role !== 'admin') {
    throw createError({
      status: 403,
      message: 'Доступ запрещён: требуется роль администратора',
    })
  }
  return session.user
}
