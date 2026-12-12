const BASE = '/api/v1'

function getToken() {
  return localStorage.getItem('mesh_token')
}

function headers() {
  const token = getToken()
  return {
    'content-type': 'application/json',
    'ngrok-skip-browser-warning': 'true', // <--- ADD THIS LINE
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  }
}

// --- Auth ---
export async function login(email: string, password: string) {
  const formData = new URLSearchParams()
  formData.append('username', email)
  formData.append('password', password)

  const r = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: formData
  })
  if (!r.ok) throw new Error('Invalid credentials')
  const data = await r.json()
  localStorage.setItem('mesh_token', data.access_token)
}

export async function register(email: string, password: string) {
  const r = await fetch(`${BASE}/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
  if (!r.ok) throw new Error('Registration failed')
  return login(email, password)
}

// --- Workflows ---
export async function createWorkflow(request: string): Promise<{ workflow_id: string }> {
  const r = await fetch(`${BASE}/workflows`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ request }),
  })
  if (!r.ok) throw new Error('create failed')
  return r.json()
}

export async function runWorkflow(id: string, request: string): Promise<void> {
  const r = await fetch(`${BASE}/workflows/${id}/run`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ request }),
  })
  if (!r.ok) throw new Error('run failed')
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

// --- Memories (Restored from Phase 3) ---
export type Memory = {
  id: string
  kind: string
  content: string
  created_at: string
  workflow_id: string | null
}

export async function listMemories(): Promise<Memory[]> {
  const r = await fetch(`${BASE}/memories?user_id=demo-user`, { headers: headers() })
  if (!r.ok) throw new Error('failed to list memories')
  return r.json()
}

export async function deleteMemory(id: string): Promise<void> {
  const r = await fetch(`${BASE}/memories/${id}?user_id=demo-user`, { 
    method: 'DELETE',
    headers: headers()
  })
  if (!r.ok) throw new Error('failed to delete memory')
}