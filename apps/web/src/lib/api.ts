export class NetworkError extends Error {}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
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
    throw new NetworkError('Le serveur ne répond pas')
  }

  const body = await response.json().catch(() => undefined)
  if (!response.ok) {
    const code = body?.error?.code ?? 'UNKNOWN'
    const message = body?.error?.message ?? 'Une erreur est survenue'
    throw new ApiError(response.status, code, message, body)
  }
  return body as T
}
