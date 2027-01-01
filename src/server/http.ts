export function reply(data: unknown, status = 200, retry?: string | null) {
  const headers = new Headers({ 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' })
  if (retry) headers.set('Retry-After', retry)
  return Response.json(data, { status, headers })
}

export async function readPost(request: Request, limit = 1024): Promise<unknown> {
  if (
    request.headers.get('origin') !== new URL(request.url).origin ||
    request.headers.get('content-type')?.split(';')[0]?.trim() !== 'application/json'
  )
    return null
  const length = Number(request.headers.get('content-length'))
  if (!Number.isInteger(length) || length < 1 || length > limit) return null
  try {
    return await request.json()
  } catch {
    return null
  }
}
