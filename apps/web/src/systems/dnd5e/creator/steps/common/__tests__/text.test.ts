import { describe, it, expect } from 'vitest'
import features from '@rpg/rules/systems/dnd5e/data/class-progression-features.json'
import { firstSentence } from '../../../../../../core/utils/firstSentence'

/** A abreviação que, no fim da primeira frase, diria que a frase foi cortada no meio. */
const ABBREVIATION = /\b(?:mod|p|pág|págs|ex|cf|nº|etc)\.$/iu

describe('firstSentence', () => {
  it('corta no ponto seguido de maiúscula, e não na abreviação', () => {
    const text = 'Sem armadura, sua CA é 10 + mod. de Destreza + mod. de Constituição. Você pode usar um escudo.'
    expect(firstSentence(text)).toBe('Sem armadura, sua CA é 10 + mod. de Destreza + mod. de Constituição.')
    expect(firstSentence('Você ganha proficiência. Ética à parte, é útil.')).toBe('Você ganha proficiência.')
    expect(firstSentence('Uma frase só')).toBe('Uma frase só')
    expect(firstSentence('')).toBe('')
  })

  it('a primeira frase de toda característica de classe e de subclasse acaba onde a frase acaba', () => {
    const all = [...Object.values(features.classes), ...Object.values(features.subclasses)].flat()
    expect(all.length).toBeGreaterThan(300)
    const broken = all
      .map(feature => ({ name: feature.name, first: firstSentence(feature.description) }))
      .filter(({ first }) => first.length === 0 || !/[.!?)]$/u.test(first) || ABBREVIATION.test(first))
      .map(({ name, first }) => `${name}: ${first}`)
    expect(broken).toEqual([])
  })
})
