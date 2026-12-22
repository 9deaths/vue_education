import type { AuthUser } from '../auth'

declare module '#auth-utils' {
  interface User extends AuthUser {}
}

export {}
