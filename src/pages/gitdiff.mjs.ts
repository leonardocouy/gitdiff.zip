import type { APIRoute } from 'astro'
import source from 'virtual:gitdiff-collector'

export const GET: APIRoute = () =>
  new Response(source, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  })
