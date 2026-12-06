import { describe, it, expect } from 'vitest'
import { getVisibleChoices, pinChecked } from '../searchChoices'
import type { StepOption } from '../stepOption'

const spell = (value: string, name: string, line: string, checked = false): StepOption => ({ value, name, line, checked })

const OPTIONS: StepOption[] = [
  spell('calm-emotions', 'Acalmar Emoções', '2º nível · encantamento · Bardo e Clérigo'),
  spell('fireball', 'Bola de Fogo', '3º nível · evocação · Feiticeiro e Mago', true),
  spell('fire-bolt', 'Raio de Fogo', 'Truque · evocação · Feiticeiro e Mago'),
  spell('light', 'Luz', 'Truque · evocação · Bardo, Clérigo, Feiticeiro e Mago'),
  spell('counterspell', 'Contramágica', '3º nível · abjuração · Bruxo, Feiticeiro e Mago'),
]

const values = (options: readonly StepOption[]) => options.map(option => option.value)

describe('a lista longa com busca', () => {
  it('fixa as marcadas', () => {
    expect([...pinChecked(OPTIONS)]).toEqual(['fireball'])
  })

  it('sem busca: as fixadas no topo e as outras na ordem dos dados, até o limite', () => {
    const visible = getVisibleChoices(OPTIONS, '', new Set(['fireball']), 2)
    expect(values(visible.shown)).toEqual(['fireball', 'calm-emotions', 'fire-bolt'])
    expect(visible.more).toBe(2)
  })

  it('a busca acha no nome e na linha, sem acento; a fixada fica no topo mesmo sem casar', () => {
    const byClass = getVisibleChoices(OPTIONS, 'clerigo', new Set(['fireball']), 10)
    expect(values(byClass.shown)).toEqual(['fireball', 'calm-emotions', 'light'])
    expect(byClass.found).toBe(2)
    expect(byClass.more).toBe(0)

    const byLevel = getVisibleChoices(OPTIONS, '3o nivel', new Set(), 10)
    expect(values(byLevel.shown)).toEqual(['fireball', 'counterspell'])
  })

  it('quantas achou conta também a fixada que casa com a busca', () => {
    const visible = getVisibleChoices(OPTIONS, 'fogo', new Set(['fireball']), 10)
    expect(values(visible.shown)).toEqual(['fireball', 'fire-bolt'])
    expect(visible.found).toBe(2)
  })

  it('marcar depois da busca não muda nada: quem fixa é a busca', () => {
    const checked = OPTIONS.map(option => (option.value === 'light' ? { ...option, checked: true } : option))
    const visible = getVisibleChoices(checked, 'fogo', new Set(['fireball']), 10)
    expect(values(visible.shown)).toEqual(['fireball', 'fire-bolt'])
  })
})
