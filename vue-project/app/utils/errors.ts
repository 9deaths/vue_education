/** Извлекает понятное сообщение об ошибке из ответа сервера или сетевой ошибки. */
export function getErrorMessage(error: unknown, fallback = 'Произошла ошибка'): string {
  if (!error) return fallback
  const err = error as {
    data?: { statusMessage?: string; message?: string }
    statusMessage?: string
    message?: string
  }
  return (
    err.data?.message ||
    err.data?.statusMessage ||
    err.statusMessage ||
    err.message ||
    fallback
  )
}
