export const namePattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i
export const keyPattern = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/
export function validSlug(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 52 &&
    namePattern.test(value.slice(0, -13)) &&
    /-[A-Za-z0-9]{12}$/.test(value)
  )
}

export function linkName(slug: string) {
  const name = slug.slice(0, -13)
  return name === 'recap' ? '' : name
}

export type Link = { slug: string; revision: number }
export type Edit = Link & { key: string }
