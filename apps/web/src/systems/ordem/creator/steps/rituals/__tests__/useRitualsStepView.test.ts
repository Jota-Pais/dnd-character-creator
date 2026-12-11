import { describe, it, expect } from 'vitest'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getCreatorStepPending, hasRitualChoices } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { getRitualDt } from '@rpg/rules/systems/ordem/utils/curseUtils'
import { RITUALS } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { completeDraft, corpus, ordemDraft, ritualOfCircle } from '@rpg/rules/test/ordemFixtures'
import { applyRitualPatch, chooseElement, chooseFavorite, chooseRitual } from '../ritualPatch'
import { describeRitualDt, getRitualsStepView } from '../useRitualsStepView'
import { getRitualSheetView } from '../ritualText'

const occultist = (ritualChoices: (string | null)[] = [], nex = 5): OrdemCharacterDraft => ({
  ...completeDraft({ class: 'occultist', nex }),
  ritualChoices,
  ritualElementChoices: {},
})
const learnDraft = () => completeDraft({ class: 'combatant', nex: 15 }, { powers: ['transcend'], paranormal: { 'slot-0': { powerId: 'learn-ritual' } } })
const view = (draft: OrdemCharacterDraft, help = false) => getRitualsStepView(draft, help)
const slot = (draft: OrdemCharacterDraft, key: string) => {
  const v = view(draft)
  return [...(v.occultist?.slots ?? []), ...(v.learn?.slots ?? []), ...v.bonus.flatMap(s => s.slots)].find(s => s.key === key)!
}

describe('getRitualsStepView', () => {
  it('o que falta é o que o motor cobra: o "Resolver agora" tem alvo exatamente quando a etapa tem pendência', () => {
    for (const draft of corpus()) {
      if (!hasRitualChoices(draft) && getCreatorStepPending(draft, 'rituals').length === 0) continue
      const pending = getCreatorStepPending(draft, 'rituals')
      expect({ name: draft.name, class: draft.class, nex: draft.nex, target: view(draft).firstPending !== null })
        .toEqual({ name: draft.name, class: draft.class, nex: draft.nex, target: pending.length > 0 })
    }
  })

  it('o Ocultista no NEX 5% escolhe três rituais de 1º círculo, um por espaço', () => {
    const v = view(occultist())
    expect(v.title).toBe('Escolha os rituais')
    expect(v.occultist).toMatchObject({ title: 'Escolhido pelo Outro Lado' })
    expect(v.occultist!.text).toMatch(/^Começa com 3 rituais de 1º círculo conhecidos/)
    expect(v.occultist!.slots.map(s => [s.title, s.meta, s.counter])).toEqual([
      ['Ritual 1', 'Inicial · 1º círculo', { chosen: 0, total: 1 }],
      ['Ritual 2', 'Inicial · 1º círculo', { chosen: 0, total: 1 }],
      ['Ritual 3', 'Inicial · 1º círculo', { chosen: 0, total: 1 }],
    ])
    const first = v.occultist!.slots[0]
    expect(first.options.every(option => option.ritual?.circle === 1)).toBe(true)
    expect(first.options).toHaveLength(RITUALS.filter(r => r.circle === 1).length)
    expect(first.hidden).toBe('Só aparecem rituais de 1º círculo: os três iniciais do Ocultista são de 1º círculo.')
    expect(v.firstPending).toBe('occultist:0')
  })

  it('cada opção diz o círculo, o elemento e o custo; a marcada some das outras listas, com o motivo', () => {
    const id = ritualOfCircle(1)
    const ritual = RITUALS.find(r => r.id === id)!
    const v = view(occultist([id]))
    const [first, second] = v.occultist!.slots
    expect(first).toMatchObject({ summary: ritual.name, counter: { chosen: 1, total: 1 }, pending: false })
    expect(first.options.find(o => o.value === id)).toMatchObject({ checked: true, line: expect.stringMatching(/^1º círculo · .+ · 1 PE$/) })
    expect(second.options.find(o => o.value === id)).toMatchObject({ checked: false, disabled: true, reason: 'Já conhecido: Ritual 1 do Ocultista.' })
  })

  it('o ritual acima do círculo do espaço fica marcado, com o motivo e o "trocar"', () => {
    const second = ritualOfCircle(2)
    const v = view(occultist([second], 25))
    const first = v.occultist!.slots[0]
    expect(first.options[0]).toMatchObject({ value: second, checked: true, reason: 'Os rituais iniciais são de 1º círculo: troque este.' })
    expect(first.needsChange).toBe(true)
    // O motor cobra a troca (M14): o espaço pende.
    expect(first.pending).toBe(true)
    expect(v.firstPending).toBe('occultist:0')
    // O espaço do NEX 25% já vai ao 2º círculo.
    const nex25 = v.occultist!.slots.find(s => s.meta.startsWith('NEX 25%'))!
    expect(nex25.meta).toBe('NEX 25% · até o 2º círculo')
    expect(nex25.options.some(o => o.value === second && o.disabled)).toBe(true)
  })

  it('o Amaldiçoar Arma pede o elemento, e o mesmo par não se repete', () => {
    const d = occultist(['amaldicoar-arma', 'amaldicoar-arma'])
    d.ritualElementChoices = { 0: 'blood' }
    const v = view(d)
    const [first, second] = v.occultist!.slots
    expect(first).toMatchObject({ summary: 'Amaldiçoar Arma de Sangue', counter: { chosen: 2, total: 2 } })
    expect(second).toMatchObject({ counter: { chosen: 1, total: 2 }, pending: true })
    expect(second.element!.label).toBe('Elemento de Amaldiçoar Arma')
    expect(second.element!.description).toMatch(/^Quando aprender este ritual, escolha um elemento/)
    expect(second.element!.picks.find(p => p.value === 'blood')).toMatchObject({
      disabled: true,
      reason: 'Amaldiçoar Arma de Sangue já é conhecido: Ritual 1 do Ocultista.',
    })
    expect(v.firstPending).toBe('occultist:1')
  })

  it('o Aprender Ritual vai até o círculo do NEX em que veio, e o motor diz o que trocar', () => {
    const d = learnDraft()
    d.paranormalPowerChoices['slot-0']!.ritualId = ritualOfCircle(2)
    const learn = slot(d, 'learn:slot-0')
    expect(learn.title).toBe('Aprender Ritual')
    expect(learn.meta).toBe('Transcender — poder de NEX 15% · até o 1º círculo')
    expect(learn.options[0]).toMatchObject({ checked: true, reason: 'Ritual de 2º círculo — nesta escolha (NEX 15%) o máximo é o 1º.' })
    expect(learn).toMatchObject({ needsChange: true, pending: true })
    expect(view(d).firstPending).toBe('learn:slot-0')
  })

  it('o Graduado escolhe os rituais do Saber Ampliado num espaço próprio', () => {
    const d = completeDraft({ class: 'occultist', nex: 10, trilha: 'scholar' })
    const v = view(d)
    expect(v.bonus.map(section => section.title)).toEqual(['Saber Ampliado (Trilha Graduado)'])
    expect(v.bonus[0].slots[0]).toMatchObject({ title: 'Ritual 1', meta: '1º círculo', pending: false })
    expect(v.firstPending).toBeNull()
    d.bonusRitualChoices = {}
    expect(view(d).firstPending).toBe(v.bonus[0].slots[0].key)
  })

  it('o espaço bônus com um ritual que o Ocultista já conhece pende, com quem o conhece (M16)', () => {
    const d = completeDraft({ class: 'occultist', nex: 10, trilha: 'scholar' })
    d.bonusRitualChoices['scholar-10-base-0'] = d.ritualChoices[0]!
    const v = view(d)
    const repeated = v.bonus[0].slots[0]
    expect(repeated.options.find(o => o.checked)).toMatchObject({ value: d.ritualChoices[0], reason: 'Já conhecido: Ritual 1 do Ocultista.' })
    expect(repeated).toMatchObject({ pending: true, needsChange: true })
    expect(v.firstPending).toBe(repeated.key)
  })

  it('o Ritual Predileto que a ficha não conhece fica marcado, com o motivo, e pende (M17)', () => {
    const d = completeDraft({ class: 'occultist', nex: 15 }, { powers: ['favored-ritual'] })
    expect(view(d).favorite).toMatchObject({ key: 'favorite', chosen: null, pending: false })
    expect(view(d).firstPending).toBeNull()
    d.favoriteRitual = ritualOfCircle(4)
    const v = view(d)
    expect(v.favorite!.options[0]).toMatchObject({ value: ritualOfCircle(4), checked: true, reason: 'Você não conhece mais este ritual: escolha outro.' })
    expect(v.favorite!.pending).toBe(true)
    expect(v.firstPending).toBe('favorite')
  })

  it('a Lâmina Maldita ensina o Amaldiçoar Arma: texto, com o custo do círculo e o elemento, que o motor cobra (M18)', () => {
    const d = completeDraft({ class: 'occultist', nex: 10, trilha: 'paranormal-blade' })
    const v = view(d)
    expect(v.grants!.items).toHaveLength(1)
    expect(v.grants!.items[0]).toMatchObject({ key: 'granted:amaldicoar-arma', source: 'Lâmina Maldita (Trilha Lâmina Paranormal)', cost: '1 PE', pending: false })
    expect(v.grants!.items[0].element!.picks).toHaveLength(4)
    expect(v.grants!.notes).toEqual([])
    expect(v.firstPending).toBeNull()
    // Sem o elemento, ou com um que o ritual não tem, o "Resolver agora" cai nele.
    delete d.ritualElementChoices['granted:amaldicoar-arma']
    expect(view(d).grants!.items[0].pending).toBe(true)
    expect(view(d).firstPending).toBe('granted:amaldicoar-arma')
    d.ritualElementChoices['granted:amaldicoar-arma'] = 'fear'
    const wrong = view(d).grants!.items[0]
    expect(wrong.element!.picks[0]).toMatchObject({ value: 'fear', checked: true, reason: 'Amaldiçoar Arma não tem o elemento Medo: escolha outro.' })
    expect(wrong.pending).toBe(true)
  })

  it('a Lâmina Maldita de quem já conhece o Amaldiçoar Arma vira desconto, e a etapa diz isso (M24)', () => {
    const d = completeDraft({ class: 'occultist', nex: 10, trilha: 'paranormal-blade' })
    d.ritualChoices[0] = 'amaldicoar-arma'
    d.ritualElementChoices = { ...d.ritualElementChoices, 0: 'death' }
    const v = view(d)
    expect(v.grants!.items).toEqual([])
    expect(v.grants!.notes).toEqual([
      'Lâmina Maldita: você já conhece Amaldiçoar Arma (Ritual 1 do Ocultista), então o custo dele cai 1 PE, em vez de você o aprender de novo.',
    ])
    const known = slot(d, 'occultist:0')
    expect(known.pending).toBe(false)
    expect(known.options.find(o => o.checked)).toMatchObject({ value: 'amaldicoar-arma', cost: '0 PE (Lâmina Maldita −1)' })
  })

  it('com a Ajuda, o custo pela Tabela 5.2 e a DT com as parcelas, que fecham com a do motor', () => {
    const d = occultist([ritualOfCircle(1)], 10)
    expect(view(d).help).toBeNull()
    const help = view(d, true).help!
    expect(help[0]).toBe('Custo pela Tabela 5.2: 1º círculo, 1 PE; 2º, 3 PE; 3º, 6 PE; 4º, 10 PE.')
    const withResistance = RITUALS.find(r => r.resistance && r.elements.length === 1)!
    expect(describeRitualDt(d).total).toBe(getRitualDt(d, withResistance).dt)
    expect(help[1]).toContain(`= ${getRitualDt(d, withResistance).dt}.`)
  })

  it('a ficha completa não tem o que resolver, e a em branco não tem rituais', () => {
    expect(view(completeDraft({ class: 'occultist', nex: 10, trilha: 'scholar' })).firstPending).toBeNull()
    const blank = view(ordemDraft())
    expect(blank).toMatchObject({ title: 'Seus rituais', occultist: null, learn: null, bonus: [], favorite: null, firstPending: null })
  })
})

describe('o texto do ritual e o que o toque grava', () => {
  it('a folha do "Ler" traz a ficha técnica com o custo e separa o Discente e o Verdadeiro', () => {
    const sheet = getRitualSheetView(occultist(), 'amaldicoar-arma', 'blood')!
    expect(sheet.elements).toEqual(['blood'])
    expect(sheet.rows.map(row => row.label)).toEqual(expect.arrayContaining(['Execução', 'Alcance', 'Alvo ou área', 'Duração', 'Custo']))
    expect(sheet.paragraphs.some(p => p.startsWith('Discente (+2 PE)'))).toBe(true)
  })

  it('os parágrafos são os da ficha impressa: as opções do efeito também ficam cada uma no seu', () => {
    const paragraphs = getRitualSheetView(occultist(), 'perturbacao', null)!.paragraphs
    expect(paragraphs[0]).toMatch(/^Você dá uma ordem/u)
    expect(paragraphs.slice(1).map(p => p.slice(0, p.indexOf(':') + 1))).toEqual([
      'Fuja:', 'Largue:', 'Pare:', 'Sente-se:', 'Venha:', 'Discente (+2 PE):', 'Verdadeiro (+5 PE):',
    ])
    expect(paragraphs[1]).toBe('Fuja: O alvo gasta seu turno tentando se afastar de você (usando todas as suas ações).')
  })

  it('trocar o ritual do espaço tira o elemento de antes; o espaço vazio de antes fica nulo', () => {
    const d = occultist(['amaldicoar-arma'])
    d.ritualElementChoices = { 0: 'blood' }
    const swapped = applyRitualPatch(d, chooseRitual(d, { kind: 'occultist', index: 0 }, ritualOfCircle(1)))
    expect(swapped.ritualChoices[0]).toBe(ritualOfCircle(1))
    expect(swapped.ritualElementChoices).toEqual({})
    const far = applyRitualPatch(d, chooseRitual(d, { kind: 'occultist', index: 2 }, ritualOfCircle(1)))
    expect(far.ritualChoices).toEqual(['amaldicoar-arma', null, ritualOfCircle(1)])
    expect(applyRitualPatch(d, chooseElement(d, { kind: 'occultist', index: 0 }, 'death')).ritualElementChoices).toEqual({ 0: 'death' })
    expect(applyRitualPatch(d, chooseElement(d, { kind: 'granted', ritualId: 'amaldicoar-arma' }, 'energy')).ritualElementChoices)
      .toMatchObject({ 'granted:amaldicoar-arma': 'energy' })
    expect(applyRitualPatch(d, chooseFavorite('amaldicoar-arma')).favoriteRitual).toBe('amaldicoar-arma')
  })

  it('o ritual do Aprender Ritual vai à escolha do poder, sem o elemento de antes', () => {
    const d = learnDraft()
    d.paranormalPowerChoices['slot-0'] = { powerId: 'learn-ritual', ritualId: 'amaldicoar-arma', ritualElement: 'blood' }
    const next = applyRitualPatch(d, chooseRitual(d, { kind: 'learn', key: 'slot-0' }, ritualOfCircle(1)))
    expect(next.paranormalPowerChoices['slot-0']).toMatchObject({ powerId: 'learn-ritual', ritualId: ritualOfCircle(1), ritualElement: undefined })
    const bonus = applyRitualPatch(d, chooseRitual(d, { kind: 'bonus', key: 'k' }, ritualOfCircle(1)))
    expect(bonus.bonusRitualChoices).toMatchObject({ k: ritualOfCircle(1) })
  })
})
