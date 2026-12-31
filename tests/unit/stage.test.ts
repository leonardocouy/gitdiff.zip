import { expect, test } from 'bun:test'
import { mondayFirst, gridFor } from '../../src/story/templates/stage'

test('keeps Sunday counts with Sunday when Radar starts on Monday', () => {
  const sundayFirst = [1, 2, 3, 4, 9, 5, 6]
  expect(mondayFirst(sundayFirst)).toEqual([2, 3, 4, 9, 5, 6, 1])
  expect(sundayFirst[0]).toBe(1)
})
test('counts stay inside a chip or switch to a texture', () => {
  expect(gridFor(7, 3)).toEqual({ columns: 3, rows: 3 })
  expect(gridFor(0, 0)).toBeNull()
  expect(gridFor(2, 401)).toBeNull()
})
