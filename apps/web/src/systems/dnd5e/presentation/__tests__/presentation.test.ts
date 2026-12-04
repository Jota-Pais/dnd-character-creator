import { describe, it, expect } from 'vitest'
import { CLASSES } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { RACES } from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { BEGINNER_CLASSES, BEGINNER_RACES } from '../beginner'
import { CLASS_PRESENTATION, RACE_PRESENTATION, ROLES } from '../legacy'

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

describe('a apresentação do criador antigo', () => {
  it('tem entrada para toda classe, com ao menos um papel válido', () => {
    for (const id of classIds) {
      const roles = CLASS_PRESENTATION[id]?.roles ?? []
      expect(roles.length, id).toBeGreaterThan(0)
      for (const role of roles) expect(ROLES[role], `${id}: ${role}`).toBeDefined()
    }
  })

  it('tem entrada para toda raça', () => {
    for (const id of raceIds) expect(RACE_PRESENTATION[id], id).toBeDefined()
  })

  it('as classes e as raças com o selo têm a nota que o criador antigo mostra nele', () => {
    for (const id of BEGINNER_CLASSES) expect(CLASS_PRESENTATION[id]?.beginnerNote ?? '', id).not.toBe('')
    for (const id of BEGINNER_RACES) expect(RACE_PRESENTATION[id]?.beginnerNote ?? '', id).not.toBe('')
  })
})
