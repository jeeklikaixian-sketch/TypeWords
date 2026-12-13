// Capture before route normalization. Never persist the callback URL.
export function readMailReturn(url: URL) {
  if (!/\/phrases\/?$/.test(url.pathname)) return
  const hash = new URLSearchParams(url.hash.slice(1))
  const error = hash.get('error_code') || url.searchParams.get('error_code') || hash.get('error')
  const access_token = hash.get('access_token')
  const refresh_token = hash.get('refresh_token')
  if (error) return { error }
  if (access_token && refresh_token) return { tokens: { access_token, refresh_token } }
  if (hash.has('access_token') || hash.has('refresh_token') || url.searchParams.has('code')) {
    return { error: 'incomplete' }
  }
}

let pending: ReturnType<typeof readMailReturn>
export function captureMailReturn() {
  const url = new URL(location.href)
  const result = readMailReturn(url)
  if (!result) return
  pending = result
  url.hash = ''
  for (const key of ['code', 'error', 'error_code', 'error_description']) url.searchParams.delete(key)
  history.replaceState(history.state, '', url.pathname + url.search)
}

export function takeMailReturn() {
  const result = pending
  pending = undefined
  return result
}
