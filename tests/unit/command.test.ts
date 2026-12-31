import { expect, test } from 'bun:test'
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { exportCommand, quickCommand } from '../../src/calendar/command'

test('the copied shell command keeps calendar files private and refuses to overwrite them', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'gitdiff-calendar-'))
  const file = join(cwd, 'calendar-2025.json')
  function run(value: string, code = 0) {
    const stub = `umask 022; gh() { echo '${value}'; return ${code}; }`
    return Bun.spawnSync(['sh', '-c', stub + '\n' + exportCommand(2025)], { cwd }).success
  }
  try {
    expect(run('denied', 1)).toBe(false)
    expect(existsSync(file)).toBe(false)
    expect(run('{"totalContributions":10}')).toBe(true)
    expect(statSync(file).mode & 0o777).toBe(0o600)
    expect(run('{"totalContributions":20}')).toBe(false)
    expect(readFileSync(file, 'utf8').trim()).toBe('{"totalContributions":10}')
  } finally {
    rmSync(cwd, { recursive: true })
  }
})

test('bounds a portable command to the selected dates', () => {
  const command = quickCommand(2024, '2024-02-29')
  expect(command).toContain('gh api graphql --hostname github.com')
  expect(command).toContain('b=2024-02-29T23:59:59Z')
  expect(command).not.toMatch(/[\r\n]|&&|\$\(|> calendar/)
  expect(() => quickCommand(2025, '2024-02-29')).toThrow()
})

test('the command reports aggregate activity with matching cutoffs', () => {
  const cmd = quickCommand(2024, '2024-02-29')
  expect(cmd).toContain('2023-02-28T23:59:59Z')
  expect(cmd).toContain('author:@me merged:2024-01-01..2024-02-29')
  expect(cmd).toContain('primaryLanguage')
  expect(cmd).toContain('is:pr reviewed-by:@me -author:@me created:2024-01-01..2024-02-29')
  expect(cmd).toContain('is:issue author:@me created:2023-01-01..2023-02-28')
  expect(cmd).toContain('is:pr author:@me is:merged merged:2023-01-01..2023-02-28')
  expect(cmd).not.toContain('login')
  expect(quickCommand(2008)).not.toContain('2007-')
})

test('one shell argument preserves the fix filter across shells with different backslash rules', () => {
  const fish = Bun.which('fish')
  if (!fish) return
  const cmd = quickCommand(2025).replace(/^gh /, "printf '%s\\0' ")
  const parse = (shell: string) => Bun.spawnSync([shell, '-c', cmd]).stdout.toString().split('\0')
  expect(parse(fish)).toEqual(parse('sh'))
})
