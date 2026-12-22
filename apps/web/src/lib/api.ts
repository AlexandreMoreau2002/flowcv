export class NetworkError extends Error {}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    public readonly reason: string,
    message: string,
    public readonly body?: unknown
  ) {
    super(message)
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      ...init,
      headers: { 'content-type': 'application/json', ...init?.headers }
    })
  } catch {
    throw new NetworkError('network')
  }

  const body = await response.json().catch(() => undefined)
  if (!response.ok) {
    const code = body?.error?.code ?? 'UNKNOWN'
    const reason = body?.error?.reason ?? 'unknown'
    const message = body?.error?.message ?? 'unknown'
    throw new ApiError(response.status, code, reason, message, body)
  }
  return body as T
}

export async function upload<T>(path: string, file: Blob, init: { method?: 'POST' | 'PUT'; name?: string } = {}): Promise<T> {
  const headers: Record<string, string> = { 'content-type': 'application/octet-stream' }
  if (init.name) headers['x-file-name'] = encodeURIComponent(init.name)
  return api<T>(path, { method: init.method ?? 'POST', body: file, headers })
}
