/** Возвращает безопасный внутренний путь для редиректа после входа. */
export function getSafeRedirect(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/')) return '/'
  if (value.startsWith('//') || /[\\\u0000-\u001f\u007f]/.test(value)) return '/'
  return value
}
