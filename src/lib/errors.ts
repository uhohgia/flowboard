/** Turn a technical error into something a person can act on. The original goes to the console. */
export function friendlyError(error: unknown): string {
  console.error(error)
  const message = error instanceof Error ? error.message : String(error)
  return /failed to fetch|networkerror|network request|load failed/i.test(message)
    ? 'Check your internet connection and try again.'
    : 'Something went wrong. Please try again.'
}
