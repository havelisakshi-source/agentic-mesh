const BASE = (
  import.meta.env.VITE_API_BASE_URL ??
  'https://path-superhero-sesame.ngrok-free.dev/api/v1'
).replace(/\/$/, '')

const NGROK_HEADER = { 'ngrok-skip-browser-warning': 'true' }

function getToken() {
  return localStorage.getItem('mesh_token')
}

export function headers() {
  const token = getToken()
  return {
    ...NGROK_HEADER,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

export function jsonHeaders() {
  return {
    'content-type': 'application/json',
    ...headers(),
  }
}

// --- Auth ---
export async function login(email: string, password: string) {
  const formData = new URLSearchParams()
  formData.append('username', email)
  formData.append('password', password)

  const r = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      ...NGROK_HEADER,
    },
    body: formData,
  })

  if (!r.ok) {
    const text = await r.text()
    throw new Error(`Login failed (${r.status}): ${text}`)
  }

  const data = await r.json()
  localStorage.setItem('mesh_token', data.access_token)
}

export async function register(email: string, password: string) {
  const r = await fetch(`${BASE}/auth/register`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...NGROK_HEADER,
    },
    body: JSON.stringify({ email, password }),
  })

  if (!r.ok) {
    const text = await r.text()
    throw new Error(`Registration failed (${r.status}): ${text}`)
  }

  await login(email, password)
}

// --- Workflows ---
export async function createWorkflow(request: string): Promise<{ workflow_id: string }> {
  const r = await fetch(`${BASE}/workflows`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify({ request }),
  })
  if (!r.ok) {
    const text = await r.text()
    throw new Error(`create failed (${r.status}): ${text}`)
  }
  return r.json()
}

export async function runWorkflow(id: string, request: string): Promise<void> {
  const r = await fetch(`${BASE}/workflows/${id}/run`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify({ request }),
  })
  if (!r.ok) {
    const text = await r.text()
    throw new Error(`run failed (${r.status}): ${text}`)
  }
}

export async function getSnapshot(id: string) {
  const r = await fetch(`${BASE}/workflows/${id}`, { headers: headers() })
  if (!r.ok) throw new Error('snapshot failed')
  return r.json()
}

export function eventsUrl(id: string): string {
  const token = getToken()
  return `${BASE}/workflows/${id}/events?token=${token}`
}

export async function getWorkflows() {
  const r = await fetch(`${BASE}/workflows`, { headers: headers() })
  if (!r.ok) throw new Error('Failed to load history')
  return r.json()
}

// --- Memories ---
export type Memory = {
  id: string
  kind: string
  content: string
  created_at: string
  workflow_id: string | null
}

export async function listMemories(): Promise<Memory[]> {
  const r = await fetch(`${BASE}/memories?user_id=demo-user`, {
    headers: headers(),
  })
  if (!r.ok) throw new Error('failed to list memories')
  return r.json()
}

export async function deleteMemory(id: string): Promise<void> {
  const r = await fetch(`${BASE}/memories/${id}?user_id=demo-user`, {
    method: 'DELETE',
    headers: headers(),
  })
  if (!r.ok) throw new Error('failed to delete memory')
}