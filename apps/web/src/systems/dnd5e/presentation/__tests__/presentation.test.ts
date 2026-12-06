import { describe, it, expect } from 'vitest'
import { CLASSES } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { RACES } from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { BEGINNER_CLASSES, BEGINNER_RACES } from '../beginner'

const classIds = CLASSES.map(c => c.id)
const raceIds = RACES.map(r => r.id)

describe('o selo "Boa para começar"', () => {
  it('só classes e raças que existem, e não todas: o selo destaca', () => {
    for (const id of BEGINNER_CLASSES) expect(classIds, id).toContain(id)
    for (const id of BEGINNER_RACES) expect(raceIds, id).toContain(id)
    expect(BEGINNER_CLASSES.size).toBeGreaterThan(0)
    expect(BEGINNER_CLASSES.size).toBeLessThan(classIds.length)
    expect(BEGINNER_RACES.size).toBeGreaterThan(0)
    expect(BEGINNER_RACES.size).toBeLessThan(raceIds.length)
  })
})
