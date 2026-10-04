export async function saveFocusSession(payload: Record<string, unknown>): Promise<void> {
  const response = await fetch('/api/focus-sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: response.statusText }))
    throw new Error(body.error || `HTTP ${response.status}`)
  }
}

export async function fetchRecentSessions(limit = 10): Promise<unknown[]> {
  const response = await fetch(`/api/focus-sessions?limit=${limit}`)
  if (!response.ok) return []
  const data = await response.json()
  return data.success && data.data ? data.data : []
}

export async function fetchGoals(): Promise<unknown[]> {
  const response = await fetch('/api/goals')
  if (!response.ok) return []
  const data = await response.json()
  return data.success && data.data ? data.data : []
}

export async function fetchTodos(): Promise<unknown[]> {
  const response = await fetch('/api/todos?filter=active')
  if (!response.ok) return []
  const data = await response.json()
  return data.success && data.data ? data.data : []
}

export async function fetchSettings(): Promise<Record<string, unknown> | null> {
  const response = await fetch('/api/settings')
  if (!response.ok) return null
  const data = await response.json()
  return data.success && data.data ? data.data : null
}
