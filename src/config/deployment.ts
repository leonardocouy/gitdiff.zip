export function deployment(target = 'local', siteUrl?: string) {
  if (!['local', 'staging', 'production'].includes(target)) throw new Error('Unknown DEPLOY_TARGET')
  if (target !== 'local' && !siteUrl) throw new Error('Set SITE_URL for this deployment')
  const url = new URL(siteUrl ?? 'http://localhost:4321')
  if ((target !== 'local' && url.protocol !== 'https:') || url.href !== url.origin + '/') {
    throw new Error('SITE_URL must be an HTTPS origin without a path or credentials')
  }
  if (target === 'production' && url.port)
    throw new Error('A production custom domain cannot include a port')
  return {
    origin: url.origin,
    database:
      target === 'production'
        ? 'a0749f8c-c70a-47a4-9e44-ecff72b2211c'
        : '9810347c-967d-495b-a71f-3b12c977a347',
    domain: target === 'production' ? url.hostname : undefined,
    deployed: target !== 'local',
    production: target === 'production',
    indexable:
      target === 'production' ||
      (target === 'local' && ['localhost', '127.0.0.1'].includes(url.hostname)),
    worker: target === 'production' ? 'github-wrapped' : 'github-wrapped-preview',
  }
}
