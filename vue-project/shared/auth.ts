/** Роли пользователей приложения. */
export type UserRole = 'user' | 'admin'

/** Данные пользователя, доступные на клиенте и сервере. */
export interface AuthUser {
  email: string
  name: string
  role: UserRole
}
