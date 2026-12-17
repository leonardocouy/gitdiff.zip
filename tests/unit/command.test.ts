import { expect, test } from 'bun:test'
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { exportCommand } from '../../src/calendar/command'

test('the copied shell command keeps calendar files private and refuses to overwrite them', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'retrogh-calendar-'))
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
