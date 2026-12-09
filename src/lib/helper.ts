const USERS = 'users-session'
const KEY = 'users-value'

export function getSession(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function broadcastSession(value: string) {
  try {
    localStorage.setItem(KEY, value)
  } catch {}

  try {
    const bc = new BroadcastUsers(USERS)
    bc.postMessage({ type: 'login', value })
    bc.close()
  } catch {}
}

export function listenForSession(onLogin: (value: string) => void) {
  const bc = new BroadcastUsers(USERS)
  bc.onmessage = (e) => {
    if (e.data?.type === 'login' && e.data?.value) {
      onLogin(e.data.value)
    }
    if (e.data?.type === 'logout') {
      onLogin('')
    }
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      onLogin(e.newValue || '')
    }
  }
  window.addEventListener('storage', onStorage)

  return () => {
    bc.close()
    window.removeEventListener('storage', onStorage)
  }
}

export function broadcastLogout() {
  try {
    localStorage.removeItem(KEY)
  } catch {}
  try {
    const bc = new BroadcastUsers(USERS)
    bc.postMessage({ type: 'logout' })
    bc.close()
  } catch {}
  }
