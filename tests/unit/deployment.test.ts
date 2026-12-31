import { expect, test } from 'bun:test'
import { deployment } from '../../src/config/deployment'

test('release builds require the real HTTPS origin', () => {
  for (const input of [
    undefined,
    'http://example.com',
    'https://example.com/path',
    'https://example.com:4321',
    'https://user:pass@example.com',
  ]) {
    expect(() => deployment('production', input)).toThrow()
  }
  expect(deployment('staging', 'https://preview.example.org/').indexable).toBe(false)
  expect(deployment('production', 'https://example.org/').origin).toBe('https://example.org')
})
test('only production claims a custom domain and uses the canonical hostname', () => {
  expect(deployment('local').domain).toBeUndefined()
  expect(deployment('staging', 'https://staging.example.org').domain).toBeUndefined()
  expect(deployment('production', 'https://Example.ORG/').domain).toBe('example.org')
})

test('unknown targets cannot publish as production', () => {
  expect(() => deployment('prod')).toThrow()
})
