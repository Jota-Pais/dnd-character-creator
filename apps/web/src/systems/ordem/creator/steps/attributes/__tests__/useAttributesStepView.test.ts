import { describe, it, expect } from 'vitest'
import { joinPt } from '@rpg/rules/core/utils/text'
import type { AttributeId } from '@rpg/rules/systems/ordem/types/attribute'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getCreatorStepPending } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { SKILLS } from '@rpg/rules/systems/ordem/utils/skillUtils'
import { corpus, ordemDraft } from '@rpg/rules/test/ordemFixtures'
import { ATTRIBUTES_HELP } from '../attributeHelp'
import { getAttributesStepView, type AttributesStepView } from '../useAttributesStepView'

const BALANCED = { agility: 2, strength: 1, intellect: 2, presence: 2, vigor: 2 }

const row = (view: AttributesStepView, id: AttributeId) => view.rows.find(item => item.id === id)!

describe('a vista da etapa Atributos', () => {
  it('o item do "Resolver agora" existe exatamente quando o motor cobra algo da etapa', () => {
    for (const draft of corpus()) {
      const pending = getCreatorStepPending(draft, 'attributes')
      expect(getAttributesStepView(draft, false).pendingTarget !== null, pending.join(' | ') || draft.name).toBe(pending.length > 0)
    }
  })

  it('a ficha em branco: todos em 1, do 0 ao 3, e os 4 pontos para distribuir', () => {
    const view = getAttributesStepView(ordemDraft(), false)
    expect(view.lead).toBe('Todos começam em 1, e você tem 4 pontos para distribuir, sem passar de 3. Um deles pode ficar em 0 e dar mais 1 ponto.')
    expect(view.rows.map(item => [item.name, item.value, item.min, item.max])).toEqual([
      ['Agilidade', 1, 0, 3],
      ['Força', 1, 0, 3],
      ['Intelecto', 1, 0, 3],
      ['Presença', 1, 0, 3],
      ['Vigor', 1, 0, 3],
    ])
    expect(view.rows.every(item => item.note === null && item.help === null)).toBe(true)
    expect(view).toMatchObject({ budget: 'Sobram 4 pontos.', showFinal: false, increases: null, help: null, pendingTarget: 'table' })
  })

  it('os motivos: o 0 de um só, o máximo de 3 e o que passou do total', () => {
    const one = getAttributesStepView(ordemDraft({ attributes: { agility: 0, strength: 1, intellect: 2, presence: 3, vigor: 3 } }), false)
    expect(row(one, 'agility')).toMatchObject({ min: 0, note: { text: '0 é o mínimo.', tone: 'reason' } })
    expect(row(one, 'strength')).toMatchObject({ min: 1, note: { text: 'Só um atributo pode ficar em 0, e Agilidade já está.', tone: 'reason' } })
    expect(row(one, 'presence').note).toEqual({ text: '3 é o máximo na criação.', tone: 'reason' })
    // O "+" apagado por falta de pontos não ganha linha: o que sobra já diz.
    expect(row(one, 'intellect')).toMatchObject({ max: 2, note: null })
    expect(one.budget).toBe('Todos os pontos distribuídos. Para subir um atributo, tire de outro.')
    // O motivo de cada botão apagado: a linha embaixo ou o que sobra, em cima.
    expect(one.rows.map(item => [item.id, item.reasons.decrease, item.reasons.increase])).toEqual([
      ['agility', 'note', 'budget'],
      ['strength', 'note', 'budget'],
      ['intellect', null, 'budget'],
      ['presence', null, 'note'],
      ['vigor', null, 'note'],
    ])

    const two = getAttributesStepView(ordemDraft({ attributes: { agility: 0, strength: 0, intellect: 3, presence: 3, vigor: 3 } }), false)
    expect(row(two, 'agility').note).toEqual({ text: 'Só um atributo pode ficar em 0, e Força também está.', tone: 'problem' })
    expect(row(two, 'strength').note).toEqual({ text: 'Só um atributo pode ficar em 0, e Agilidade também está.', tone: 'problem' })

    const high = getAttributesStepView(ordemDraft({ attributes: { agility: 4, strength: 0, intellect: 2, presence: 2, vigor: 1 } }), false)
    expect(row(high, 'agility')).toMatchObject({ max: 3, note: { text: 'Passou de 3, o máximo na criação: diminua.', tone: 'problem' } })
    expect(row(high, 'agility').reasons).toEqual({ decrease: null, increase: 'note' })

    expect(getAttributesStepView(ordemDraft({ attributes: { ...BALANCED, vigor: 3 } }), false).budget).toBe('Passou 1 ponto do total: tire de algum atributo.')
    expect(getAttributesStepView(ordemDraft({ attributes: { ...BALANCED, vigor: 1 } }), false).budget).toBe('Sobra 1 ponto.')
  })

  it('no NEX 20%, o aumento alcançado, que é o item que falta com os valores certos', () => {
    const view = getAttributesStepView(ordemDraft({ nex: 20, attributes: { ...BALANCED } }), false)
    expect(view.showFinal).toBe(true)
    expect(view.increases).toMatchObject({
      intro: 'Nos NEX 20%, 50%, 80% e 95%, um atributo à sua escolha ganha +1. Por esses aumentos, nenhum passa de 5.',
      dormant: null,
    })
    expect(view.increases!.slots.map(slot => [slot.nex, slot.chosenName, slot.needsChange])).toEqual([[20, null, false]])
    expect(view.pendingTarget).toBe(0)
  })

  it('o +1 que passaria de 5 se apaga; o marcado que já passa pede a troca', () => {
    const capped = ordemDraft({
      nex: 80,
      attributes: { agility: 3, strength: 3, intellect: 1, presence: 1, vigor: 1 },
      attributeIncreaseChoices: ['agility', 'agility', null],
    })
    const view = getAttributesStepView(capped, false)
    const third = view.increases!.slots[2]
    expect(third.options.find(option => option.value === 'agility')).toEqual({
      value: 'agility',
      name: 'Agilidade',
      checked: false,
      disabled: true,
      reason: 'Com +1, passaria de 5, o teto dos aumentos.',
    })
    expect(third.options.find(option => option.value === 'strength')).toMatchObject({ disabled: false, reason: undefined })
    expect(row(view, 'agility').final).toBe(5)

    const wasted = getAttributesStepView(ordemDraft({ ...capped, attributeIncreaseChoices: ['agility', 'agility', 'agility'] }), false).increases!.slots
    expect(wasted.map(slot => slot.needsChange)).toEqual([false, false, true])
    expect(wasted[2]).toMatchObject({ chosenName: 'Agilidade' })
    expect(wasted[2].options[0]).toMatchObject({
      checked: true,
      disabled: false,
      reason: 'Este +1 passa de 5, o teto dos aumentos: troque por outro atributo.',
    })
    // O motor cobra a troca (M12), e o "Resolver agora" leva ao aumento que passa do teto.
    expect(getAttributesStepView(ordemDraft({ ...capped, attributeIncreaseChoices: ['agility', 'agility', 'agility'] }), false).pendingTarget).toBe(2)
  })

  it('o que a ficha guarda e não é atributo: a escolha pede a troca, sem sumir', () => {
    const stored = ['sorte'] as unknown as OrdemCharacterDraft['attributeIncreaseChoices']
    const slot = getAttributesStepView(ordemDraft({ nex: 20, attributes: { ...BALANCED }, attributeIncreaseChoices: stored }), false).increases!.slots[0]
    expect(slot).toMatchObject({ unknown: 'sorte', chosenName: null, needsChange: true })
    expect(slot.options.some(option => option.checked)).toBe(false)
    expect(getAttributesStepView(ordemDraft({ nex: 20, attributes: { ...BALANCED }, attributeIncreaseChoices: stored }), false).pendingTarget).toBe(0)
  })

  it('o aumento guardado acima do NEX fica numa nota e não entra no final', () => {
    const at35 = getAttributesStepView(ordemDraft({ nex: 35, attributes: { ...BALANCED }, attributeIncreaseChoices: ['strength', 'agility'] }), false)
    expect(at35.increases!.slots).toHaveLength(1)
    expect(at35.increases!.dormant).toBe('O aumento do NEX 50% (Agilidade) fica guardado e só vale quando o NEX chegar lá.')
    expect([row(at35, 'agility').final, row(at35, 'strength').final]).toEqual([2, 2])

    const at15 = getAttributesStepView(ordemDraft({ nex: 15, attributes: { ...BALANCED }, attributeIncreaseChoices: ['strength', 'agility'] }), false)
    expect(at15.showFinal).toBe(false)
    expect(at15.increases).toMatchObject({
      slots: [],
      dormant: 'Os aumentos dos NEX 20% (Força) e 50% (Agilidade) ficam guardados e só valem quando o NEX chegar lá.',
    })
  })

  it('com a Ajuda: a rolagem pelo valor no NEX e o que ele soma na ficha, com os números do motor', () => {
    const view = getAttributesStepView(ordemDraft({ attributes: { ...BALANCED }, class: 'combatant', nex: 5 }), true)
    expect(view.help).toBe(ATTRIBUTES_HELP)
    const agilitySkills = joinPt(SKILLS.filter(skill => skill.attribute === 'agility').map(skill => skill.name))
    expect(row(view, 'agility').help).toEqual({
      roll: `Nos testes de ${agilitySkills}, você rola 2d20 e fica com o melhor.`,
      sheet: 'Soma 2 na Defesa (10 + Agilidade + proteção).',
    })
    expect(row(view, 'strength').help!.sheet).toBe('Carga de 5 espaços. Soma 1 no dano corpo a corpo e com armas de arremesso.')
    expect(row(view, 'intellect').help!.sheet).toBe('Dá 2 perícias treinadas a mais, à sua escolha, na etapa Perícias.')
    expect(row(view, 'presence').help!.sheet).toBe('Soma 2 nos PE do início e de cada novo NEX. Com Combatente, no NEX 5%, a fórmula da classe dá 8 PE.')
    expect(row(view, 'vigor').help!.sheet).toBe('Soma 2 nos PV do início e de cada novo NEX. Com Combatente, no NEX 5%, a fórmula da classe dá 28 PV.')

    const zero = getAttributesStepView(ordemDraft({ attributes: { agility: 3, strength: 0, intellect: 2, presence: 2, vigor: 2 } }), true)
    expect(row(zero, 'strength').help).toEqual({
      roll: 'Nos testes de Atletismo e Luta, a ficha mostra 0d20: com 0, o livro manda rolar 2d20 e ficar com o pior.',
      sheet: 'Carga de 2 espaços. Não soma nada no dano corpo a corpo e com armas de arremesso.',
    })

    // O Intelecto aumentado também dá perícia (p. 15): a linha conta pelo valor no NEX, como o motor.
    const raised = getAttributesStepView(ordemDraft({ nex: 20, attributes: { ...BALANCED }, attributeIncreaseChoices: ['intellect'] }), true)
    expect(row(raised, 'intellect').help).toMatchObject({
      roll: expect.stringMatching(/você rola 3d20 e fica com o melhor\.$/),
      sheet: 'Dá 3 perícias treinadas a mais, à sua escolha, na etapa Perícias.',
    })
  })
})
