import { describe, it, expect } from 'vitest'
import { SPELLS } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { formatSpellDuration } from '../spellDuration'

const spell = (id: string) => {
  const found = SPELLS.find(s => s.id === id)
  if (!found) throw new Error(`magia ${id} não encontrada`)
  return found
}

describe('formatSpellDuration', () => {
  it('põe a concentração na frente da duração', () => {
    expect(formatSpellDuration(spell('bless'))).toBe('Concentração, até 1 minuto')
  })

  it('não repete a concentração que a duração já traz', () => {
    expect(spell('haste').duration).toMatch(/^Concentração/)
    expect(formatSpellDuration(spell('haste'))).toBe(spell('haste').duration)
  })

  it('a magia sem concentração fica com a duração do livro', () => {
    expect(formatSpellDuration(spell('magic-missile'))).toBe('instantânea')
  })

  it('nenhuma magia sai com a concentração repetida', () => {
    for (const s of SPELLS) expect(formatSpellDuration(s)).not.toMatch(/concentração,\s*concentração/iu)
  })
})
