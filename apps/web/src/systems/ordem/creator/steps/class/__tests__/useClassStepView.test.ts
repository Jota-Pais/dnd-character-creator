import { describe, it, expect, afterEach, vi } from 'vitest'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemClassId } from '@rpg/rules/systems/ordem/types/class'
import { getOrdemClass } from '@rpg/rules/systems/ordem/utils/classUtils'
import { getCreatorStepPending } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { getParanormalPower } from '@rpg/rules/systems/ordem/utils/paranormalPowerUtils'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { getRitualById } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { getTrilha } from '@rpg/rules/systems/ordem/utils/trilhaUtils'
import { corpus, ordemDraft, ritualOfCircle } from '@rpg/rules/test/ordemFixtures'
import { useOrdemStore } from '../../../../stores/characterStore'
import { getClassChangeLosses } from '../classLosses'
import { getClassProgressionRows } from '../classProgression'
import { getClassStepView } from '../useClassStepView'

const BALANCED = { agility: 2, strength: 1, intellect: 2, presence: 2, vigor: 2 }

/** O campo guarda alguma escolha: o vazio (null, [], {}, [[]]) não se perde. */
function hasContent(value: unknown): boolean {
  if (value === null || value === undefined || value === '') return false
  if (Array.isArray(value)) return value.some(hasContent)
  if (typeof value === 'object') return Object.values(value).some(hasContent)
  return true
}

describe('a vista da etapa Classe', () => {
  it('o item do "Resolver agora" existe exatamente quando o motor cobra algo da etapa, e aí a etapa mostra a lista', () => {
    for (const draft of corpus()) {
      const pending = getCreatorStepPending(draft, 'class')
      const view = getClassStepView(draft, false)
      expect(view.pendingTarget !== null, pending.join(' | ') || draft.name).toBe(pending.length > 0)
      if (pending.length > 0) expect(view.focus).toBeNull()
    }
  })

  it('a lista: as três classes com o papel, sem conta com a Ajuda desligada', () => {
    const view = getClassStepView(ordemDraft(), false)
    expect(view.catalog.items.map(item => [item.name, item.line, item.fit])).toEqual([
      ['Combatente', 'Treinado para lutar com todo tipo de armas, e com a força e a coragem para encarar os perigos de frente.', null],
      ['Especialista', 'Com conhecimento, esperteza e lábia, este agente é focado em resolver problemas diversos.', null],
      ['Ocultista', 'Um estudioso do paranormal, que busca entender os mistérios dos elementos e usá-los a seu favor.', null],
    ])
    expect(view).toMatchObject({ classId: null, currentName: null, focus: null, losses: [], pendingTarget: 'catalog' })
    expect(view.catalog).toMatchObject({ help: null, unknown: null })
  })

  it('com a Ajuda: os PV e os PE de cada classe pela fórmula dela, com os atributos no NEX', () => {
    const view = getClassStepView(ordemDraft({ attributes: { ...BALANCED }, nex: 5 }), true)
    expect(view.catalog.help).toBe('Com Vigor 2 e Presença 2, no NEX 5%: os PV e os PE de cada classe, pela fórmula dela.')
    expect(view.catalog.items.map(item => item.fit)).toEqual(['28 PV e 8 PE', '23 PV e 10 PE', '18 PV e 12 PE'])

    expect(getClassStepView(ordemDraft({ nex: 5 }), true).catalog.help).toBe('Distribua os atributos antes, e a Ajuda mostra os PV e os PE de cada classe.')

    // O aumento alcançado entra na conta; o guardado acima do NEX, não.
    const raised = getClassStepView(ordemDraft({ attributes: { ...BALANCED }, nex: 20, attributeIncreaseChoices: ['vigor', 'presence'] }), true)
    expect(raised.catalog.help).toBe('Com Vigor 3 e Presença 2, no NEX 20%: os PV e os PE de cada classe, pela fórmula dela.')
    expect(raised.catalog.items[0].fit).toBe('51 PV e 20 PE')
  })

  it('escolhida: o fixo em texto, a habilidade, a progressão até o NEX e as próximas linhas', () => {
    const occultist = getOrdemClass('occultist')!
    const view = getClassStepView(ordemDraft({ attributes: { ...BALANCED }, class: 'occultist', nex: 20 }), false)
    expect(view.focus).toMatchObject({
      name: 'Ocultista',
      lead: occultist.description,
      help: null,
      gainsTitle: 'Você ganha até o NEX 20%',
      gains: [
        { label: 'Pontos de vida', value: '12 + Vigor no início e 2 + Vigor a cada novo NEX' },
        { label: 'Pontos de esforço', value: '4 + Presença no início e 4 + Presença a cada novo NEX' },
        { label: 'Sanidade', value: '20 no início e 5 a cada novo NEX' },
        { label: 'Perícias', value: 'Ocultismo e Vontade' },
        { label: 'Proficiências', value: 'Armas simples' },
      ],
      later: ['NEX 25%: Escolhido pelo Outro Lado (2º círculo)', 'NEX 30%: Poder de ocultista', 'NEX 35%: Grau de treinamento', 'NEX 40%: Habilidade de trilha'],
    })
    expect(view.focus!.features).toEqual([
      { name: 'Escolhido pelo Outro Lado', text: occultist.classAbility.description },
      { name: 'NEX 10%: Habilidade de trilha' },
      { name: 'NEX 15%: Poder de ocultista' },
      { name: 'NEX 20%: Aumento de atributo' },
    ])

    const combatant = getClassStepView(ordemDraft({ class: 'combatant', nex: 5 }), false).focus!
    expect(combatant.gainsTitle).toBe('Você ganha')
    expect(combatant.gains.map(gain => gain.label)).toEqual(['Pontos de vida', 'Pontos de esforço', 'Sanidade', 'Proficiências'])
    expect(combatant.gains[3].value).toBe('Armas simples e táticas; proteções leves')
  })

  it('a progressão pela cadência do motor e os degraus da habilidade de classe, com as palavras das tabelas', () => {
    const rows = getClassProgressionRows(getOrdemClass('combatant')!)
    expect(rows.map(row => row.nex)).toEqual([10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 99])
    expect(rows.find(row => row.nex === 50)!.text).toBe('NEX 50%: Aumento de atributo e versatilidade')
    expect(rows.find(row => row.nex === 99)!.text).toBe('NEX 99%: Habilidade de trilha')
    // M26: os degraus depois do NEX 5%, na frente da linha, como nas Tabelas 1.3 e 1.4.
    expect(rows.find(row => row.nex === 25)!.text).toBe('NEX 25%: Ataque Especial (3 PE, +10)')
    expect(rows.find(row => row.nex === 85)!.text).toBe('NEX 85%: Ataque Especial (5 PE, +20)')
    const specialist = getClassProgressionRows(getOrdemClass('specialist')!)
    expect(specialist.find(row => row.nex === 40)!.text).toBe('NEX 40%: Engenhosidade (veterano) e habilidade de trilha')
    expect(specialist.find(row => row.nex === 75)!.text).toBe('NEX 75%: Engenhosidade (expert) e poder de especialista')
    expect(specialist.find(row => row.nex === 55)!.text).toBe('NEX 55%: Perito (4 PE, +1d10)')
    expect(specialist.some(row => row.nex === 5)).toBe(false)
  })

  it('as notas: onde ficam as perícias, a trilha e os poderes, e os rituais', () => {
    expect(getClassStepView(ordemDraft({ attributes: { ...BALANCED }, class: 'combatant', nex: 5 }), false).focus!.notes).toEqual([
      'Na etapa Perícias, você escolhe Luta ou Pontaria, Fortitude ou Reflexos e 3 perícias livres.',
      'A trilha chega no NEX 10%, e o primeiro poder de combatente, no NEX 15%: os dois se escolhem na etapa Trilha e poderes.',
    ])
    expect(getClassStepView(ordemDraft({ attributes: { ...BALANCED }, class: 'specialist', nex: 10 }), false).focus!.notes).toEqual([
      'Na etapa Perícias, você escolhe 9 perícias livres e as 2 perícias do Perito.',
      'A trilha se escolhe na etapa Trilha e poderes; o primeiro poder de especialista chega no NEX 15%.',
    ])
    expect(getClassStepView(ordemDraft({ attributes: { ...BALANCED }, class: 'occultist', nex: 15 }), false).focus!.notes).toEqual([
      'Na etapa Perícias, você escolhe 5 perícias livres.',
      'A trilha e os poderes de ocultista se escolhem na etapa Trilha e poderes.',
      'Os rituais se escolhem na etapa Rituais.',
    ])
  })

  it('com a Ajuda, a conta dos PV e dos PE no escolhido', () => {
    expect(getClassStepView(ordemDraft({ attributes: { ...BALANCED }, class: 'combatant', nex: 5 }), true).focus!.help).toEqual({
      text: 'Com Vigor 2 e Presença 2, no NEX 5%. O valor inicial vale no NEX 0%, e cada NEX novo até o 5% soma o ganho: é 1.',
      gains: [
        { label: 'Pontos de vida', value: '20 + 2 + (4 + 2) × 1 = 28' },
        { label: 'Pontos de esforço', value: '2 + 2 + (2 + 2) × 1 = 8' },
      ],
    })
    expect(getClassStepView(ordemDraft({ attributes: { ...BALANCED }, class: 'combatant', nex: 0 }), true).focus!.help).toEqual({
      text: 'Com Vigor 2 e Presença 2, no NEX 0%: só o valor inicial.',
      gains: [
        { label: 'Pontos de vida', value: '20 + 2 = 22' },
        { label: 'Pontos de esforço', value: '2 + 2 = 4' },
      ],
    })
    expect(getClassStepView(ordemDraft({ class: 'combatant', nex: 5 }), true).focus!.help).toBeNull()
  })

  it('a classe que o app não conhece: a lista, com o aviso, é o item que falta', () => {
    const view = getClassStepView(ordemDraft({ class: 'mago' as OrdemClassId }), false)
    expect(view).toMatchObject({ classId: 'mago', currentName: 'mago', focus: null, pendingTarget: 'catalog' })
    expect(view.catalog.unknown).toBe('mago')
  })
})

describe('o que a troca de classe apaga', () => {
  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
  })

  it('cada campo de uma frase muda no setClass da store; o que muda sem frase não guardava nada', () => {
    vi.useFakeTimers()
    for (const draft of corpus()) {
      if (!draft.class) continue
      const losses = getClassChangeLosses(draft)
      useOrdemStore.setState({ draft: structuredClone(draft) })
      useOrdemStore.getState().setClass(draft.class === 'combatant' ? 'occultist' : 'combatant')
      const after = useOrdemStore.getState().draft
      const changed = (Object.keys(after) as (keyof OrdemCharacterDraft)[]).filter(key => JSON.stringify(after[key]) !== JSON.stringify(draft[key]))
      const reported = new Set(losses.flatMap(loss => loss.keys))
      for (const key of reported) expect(changed, `${draft.class} ${draft.nex}: ${key}`).toContain(key)
      for (const key of changed) {
        if (key === 'class' || reported.has(key)) continue
        expect(hasContent(draft[key]), `${draft.class} ${draft.nex}: ${key} mudou sem frase`).toBe(false)
      }
    }
  })

  it('as frases, com os nomes do motor', () => {
    const ritual = ritualOfCircle(1)
    const draft = ordemDraft({
      class: 'specialist',
      nex: 50,
      classFreeSkillChoices: ['stealth', 'crime'],
      expertSkillChoices: ['stealth'],
      trilha: 'negotiator',
      powerChoices: ['skill-training'],
      skillGradeChoices: [['stealth'], []],
      versatilityChoice: { kind: 'trilha', trilhaId: 'field-medic' },
      ritualChoices: [ritual],
      paranormalPowerChoices: { origin: { powerId: 'learn-ritual' }, 'slot-0': { powerId: 'learn-ritual' } },
    })
    expect(getClassChangeLosses(draft).map(loss => loss.text)).toEqual([
      'as perícias escolhidas da classe (Furtividade e Crime)',
      'as perícias do Perito (Furtividade)',
      `a trilha ${getTrilha('negotiator')!.name}`,
      `o poder de classe ${getPower('skill-training')!.name}`,
      'os graus de treinamento do NEX 35%',
      `a Versatilidade (trilha ${getTrilha('field-medic')!.name})`,
      `o ritual ${getRitualById(ritual)!.name}`,
      `o poder paranormal do Transcender (${getParanormalPower('learn-ritual')!.name})`,
    ])
    // A ficha sem escolha nenhuma da classe não tem o que perder.
    expect(getClassChangeLosses(ordemDraft({ class: 'combatant' }))).toEqual([])
  })
})
