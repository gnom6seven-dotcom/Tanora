import type { CompileRequest, CompileResponse, Preset } from './types'
import { MOCK_PRESETS, mockCompile } from './mock'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const FORCE_MOCK = import.meta.env.VITE_USE_MOCKS === 'true'

/** The engine rejected the input (4xx). Show it; falling back to the mock would hide the mistake. */
export class InputError extends Error {}

async function get<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, { ...init, signal: AbortSignal.timeout(init?.method === 'POST' ? 20000 : 3000) })
  if (res.status >= 400 && res.status < 500) {
    const body = await res.json().catch(() => null)
    throw new InputError(body?.error?.message ?? `Engine rejected the request (${res.status})`)
  }
  if (!res.ok) throw new Error(`${path} → ${res.status}`)
  return res.json() as Promise<T>
}

/** true = engine reachable. Any failure means we run on the local mock. */
export async function checkHealth(): Promise<boolean> {
  if (FORCE_MOCK) return false
  try {
    const h = await get<{ status: string }>('/api/health')
    return h.status === 'ok'
  } catch {
    return false
  }
}

export async function fetchPresets(live: boolean): Promise<Preset[]> {
  if (!live) return MOCK_PRESETS
  try {
    return await get<Preset[]>('/api/presets')
  } catch {
    return MOCK_PRESETS
  }
}

export async function compile(req: CompileRequest, live: boolean): Promise<{ data: CompileResponse; live: boolean }> {
  if (live) {
    try {
      const data = await get<CompileResponse>('/api/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      })
      return { data, live: true }
    } catch (e) {
      if (e instanceof InputError) throw e
      console.warn('Engine compile failed, falling back to Preview Mock:', e)
    }
  }
  return { data: mockCompile(req), live: false }
}
