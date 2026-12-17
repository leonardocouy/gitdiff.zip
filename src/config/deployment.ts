export function deployment(target = 'local', siteUrl?: string) {
  if (!['local', 'staging', 'production'].includes(target)) throw new Error('Unknown DEPLOY_TARGET')
  if (target !== 'local' && !siteUrl) throw new Error('Set SITE_URL for this deployment')
  const url = new URL(siteUrl ?? 'http://localhost:4321')
  if ((target !== 'local' && url.protocol !== 'https:') || url.href !== url.origin + '/') {
    throw new Error('SITE_URL must be an HTTPS origin without a path or credentials')
  }
  return {
    origin: url.origin,
    deployed: target !== 'local',
    indexable: target === 'production',
    worker: target === 'production' ? 'github-wrapped' : 'github-wrapped-preview',
  }
}
