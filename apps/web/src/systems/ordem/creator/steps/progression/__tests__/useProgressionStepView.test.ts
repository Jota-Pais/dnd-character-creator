import { describe, it, expect } from 'vitest'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getCreatorStepPending } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { getTrilha } from '@rpg/rules/systems/ordem/utils/trilhaUtils'
import { completeDraft, corpus, incompleteDrafts, ordemDraft } from '@rpg/rules/test/ordemFixtures'
import { powerLosses, type PowerSlotView } from '../powerView'
import { trilhaReading } from '../trilhaView'
import { getProgressionStepView, type ProgressionStepView } from '../useProgressionStepView'

const CASES = new Map(incompleteDrafts())
/** Um caso do leque de fichas incompletas do motor, pelo nome. */
function incomplete(label: string): OrdemCharacterDraft {
  const draft = CASES.get(label)
  if (!draft) throw new Error(`sem o caso "${label}"`)
  return structuredClone(draft)
}

function slotOf(view: ProgressionStepView, key: string): PowerSlotView {
  const slot = view.slots.find(item => item.key === key)
  if (!slot) throw new Error(`sem o espaço ${key}: ${view.slots.map(item => item.key).join(', ')}`)
  return slot
}

const combatant35 = () => completeDraft({ class: 'combatant', nex: 35 })
const specialist50 = () => completeDraft({ class: 'specialist', nex: 50 })
const elementSpecialist = () => completeDraft({ class: 'occultist', nex: 45 }, { powers: ['element-specialist'] })
const resistTranscend = () => completeDraft(
  { class: 'combatant', nex: 15 },
  { powers: ['transcend'], paranormal: { 'slot-0': { powerId: 'resist-element', element: 'death' } } },
)

/** A Versatilidade com a própria trilha da ficha: o motor ainda não a recusa (lista de correções da C5). */
function versatilityWithMainTrilha(): OrdemCharacterDraft {
  const draft = specialist50()
  return { ...draft, versatilityChoice: { kind: 'trilha', trilhaId: draft.trilha! } }
}

describe('a vista da etapa Trilha e poderes', () => {
  it('o primeiro item que falta é o primeiro do motor, em todo o leque de fichas', () => {
    for (const draft of [...corpus(), versatilityWithMainTrilha()]) {
      const view = getProgressionStepView(draft, false)
      const pending = getCreatorStepPending(draft, 'progression')
      const label = `${draft.class} NEX ${draft.nex}: ${pending.join(' | ') || 'nada'}`
      expect(view.firstPending !== null, label).toBe(pending.length > 0)
      const first = pending[0]
      if (view.firstPending === 'trilha') {
        expect(first, label).toMatch(/trilha/)
        expect(first, label).not.toMatch(/Versatilidade/)
      } else if (view.firstPending === 'versatility') {
        expect(first, label).toMatch(/Versatilidade/)
      } else if (view.firstPending) {
        expect(first, label).toContain(`NEX ${slotOf(view, view.firstPending).nex}%`)
      }
    }
  })

  it('sem a classe, ou com uma que o app não conhece: o que falta e o botão até a Classe', () => {
    for (const draft of [incomplete('sem classe'), ordemDraft({ nex: 10 })]) {
      const view = getProgressionStepView(draft, false)
      expect(view.missing).toEqual({ title: 'Falta escolher a classe.', button: 'Escolher a classe' })
      expect(view.trilha).toBeNull()
      expect(view.slots).toEqual([])
      expect(view.firstPending).toBeNull()
      // A classe que falta é pendência da etapa Classe, não desta.
      expect(getCreatorStepPending(draft, 'progression')).toEqual([])
    }
    expect(getProgressionStepView(incomplete('classe desconhecida'), false).missing).toEqual({
      title: 'Falta trocar a classe desconhecida (mago).',
      button: 'Trocar a classe',
    })
  })

  it('abaixo do NEX 10%: a frase do quando, sem trilha nem poder', () => {
    const view = getProgressionStepView(completeDraft({ class: 'combatant', nex: 5 }), false)
    expect(view.early).toBe('No NEX 5%, ainda não há o que escolher aqui: a trilha chega no NEX 10%, e o 1º poder de classe, no NEX 15%.')
    expect(view.trilha).toBeNull()
    expect(view.slots).toEqual([])
    expect(view.versatility).toBeNull()
  })

  it('o catálogo das trilhas: cada uma com o que dá em cada NEX, e a ficha sem trilha cobra a escolha', () => {
    const view = getProgressionStepView(incomplete('sem trilha'), false)
    const trilha = view.trilha!
    expect(trilha.focus).toBeNull()
    expect(trilha.pending).toBe('pick')
    expect(view.firstPending).toBe('trilha')
    expect(trilha.lead).toBe('A trilha dá uma habilidade no NEX 10%, 40%, 65% e 99%.')
    expect(trilha.options.map(option => option.name)).toEqual([
      'Aniquilador', 'Comandante de Campo', 'Guerreiro', 'Operações Especiais', 'Tropa de Choque',
    ])
    const warrior = trilha.options.find(option => option.value === 'warrior')!
    expect(warrior.features.map(feature => [feature.nex, feature.name, feature.reached])).toEqual([
      [10, 'Técnica Letal', true], [40, 'Revidar', false], [65, 'Força Opressora', false], [99, 'Potência Máxima', false],
    ])
    expect(trilha.options.every(option => !option.checked && !option.disabled)).toBe(true)
  })

  it('a trilha escolhida vira o foco: o que ela já dá, o que vem nos próximos NEX e onde ficam as escolhas dela', () => {
    const draft = completeDraft({ class: 'combatant', nex: 40 })
    const focus = getProgressionStepView(draft, false).trilha!.focus!
    expect(focus.name).toBe(getTrilha(draft.trilha!)!.name)
    expect(focus.reached.map(item => item.name)).toEqual(getTrilha(draft.trilha!)!.features.filter(f => f.nex <= 40).map(f => `NEX ${f.nex}% · ${f.name}`))
    expect(focus.later.map(item => item.name)).toEqual(getTrilha(draft.trilha!)!.features.filter(f => f.nex > 40).map(f => `NEX ${f.nex}% · ${f.name}`))
    expect(focus.issue).toBeNull()

    const scholar = getProgressionStepView(completeDraft({ class: 'occultist', nex: 55, trilha: 'scholar' }), false).trilha!.focus!
    expect(scholar.notes).toEqual(['Na etapa Rituais: os rituais extras do Saber Ampliado e os rituais extras do Grimório Ritualístico.'])
  })

  it('a trilha que não vale: o requisito de perícia, a de outra classe e a desconhecida, marcadas com o motivo', () => {
    const medic = getProgressionStepView(incomplete('Médico de Campo sem Medicina'), false)
    expect(medic.trilha!.focus!.issue).toEqual({
      text: 'Médico de Campo pede treino em Medicina: troque de trilha ou treine Medicina na etapa Perícias.',
      skill: 'Medicina',
    })
    expect(medic.trilha!.pending).toBe('issue')
    expect(medic.firstPending).toBe('trilha')

    const other = getProgressionStepView(incomplete('trilha de outra classe'), false).trilha!
    expect(other.focus).toBeNull()
    expect(other.options[0]).toMatchObject({
      value: 'infiltrator', name: 'Infiltrador', checked: true, disabled: false,
      reason: 'É uma trilha do Especialista, não do Combatente: escolha uma da lista.',
    })
    const unknown = getProgressionStepView(incomplete('trilha desconhecida'), false).trilha!
    expect(unknown.options[0]).toMatchObject({ value: 'samurai', name: 'samurai', checked: true, reason: 'O app não conhece esta trilha: escolha uma da lista.' })
  })

  it('os espaços de poder: um por NEX alcançado, o bloqueado com o motivo do motor e o pré-requisito do livro', () => {
    const view = getProgressionStepView(combatant35(), false)
    expect(view.className).toBe('Combatente')
    expect(view.slots.map(slot => [slot.key, slot.nex, slot.pending])).toEqual([['slot-0', 15, null], ['slot-1', 30, null]])
    expect(view.firstPending).toBeNull()

    const empty = slotOf(getProgressionStepView({ ...completeDraft({ class: 'combatant', nex: 15 }), powerChoices: [] }, false), 'slot-0')
    expect(empty).toMatchObject({ pending: 'pick', counter: { chosen: 0, total: 1 }, chosen: null, summary: undefined })
    const twoWeapons = empty.options.find(option => option.value === 'two-weapon-fighting')!
    expect(twoWeapons.disabled).toBe(true)
    expect(twoWeapons.reason).toMatch(/\.$/)
    expect(twoWeapons.note).toBe('Pré-requisito: Agilidade 3, treinado em Luta ou Pontaria.')
    expect(empty.options.find(option => option.value === 'tireless')).toMatchObject({ disabled: false, reason: undefined })
  })

  it('o poder que não vale fica marcado, com o motivo, e é o item que falta', () => {
    const prerequisite = getProgressionStepView(incomplete('poder sem o pré-requisito'), false)
    const slot = slotOf(prerequisite, 'slot-0')
    expect(slot).toMatchObject({ pending: 'issue', needsChange: true, summary: 'Combater com Duas Armas' })
    expect(slot.chosen!.issue).toBeTruthy()
    expect(slot.options.find(option => option.checked)).toMatchObject({ value: 'two-weapon-fighting', disabled: false, reason: slot.chosen!.issue })
    expect(prerequisite.firstPending).toBe('slot-0')

    const otherClass = slotOf(getProgressionStepView(incomplete('poder de outra classe'), false), 'slot-0')
    expect(otherClass.options[0]).toMatchObject({
      value: 'hacker', name: 'Hacker', checked: true, reason: 'É um poder do Especialista, não do Combatente: escolha outro.',
    })
    expect(otherClass.chosen!.issue).toBe('É um poder do Especialista, não do Combatente: escolha outro.')

    expect(getProgressionStepView(incomplete('um poder vazio'), false).firstPending).toBe('slot-1')
  })

  it('o elemento do Especialista em Elemento: os quatro elementos, o escolhido no resumo e a pendência sem ele', () => {
    const slot = slotOf(getProgressionStepView(elementSpecialist(), false), 'slot-0')
    expect(slot.summary).toBe('Especialista em Elemento (Sangue)')
    expect(slot.counter).toEqual({ chosen: 2, total: 2 })
    expect(slot.pending).toBeNull()
    expect(slot.chosen!.element!.items.map(item => [item.value, item.checked])).toEqual(
      expect.arrayContaining([['blood', true], ['death', false], ['knowledge', false], ['energy', false]]),
    )
    expect(slot.chosen!.element!.items).toHaveLength(4)
    expect(slot.chosen!.element!.help).toBeNull()

    const missing = getProgressionStepView(incomplete('Especialista em Elemento sem elemento'), false)
    expect(slotOf(missing, 'slot-0')).toMatchObject({ pending: 'element', counter: { chosen: 1, total: 2 }, summary: 'Especialista em Elemento' })
    expect(missing.firstPending).toBe('slot-0')
  })

  it('o elemento do Mestre em Elemento fica no do Especialista: os outros bloqueados, com o motivo (p. 34, M6)', () => {
    const master = completeDraft({ class: 'occultist', nex: 45 }, { powers: ['element-specialist', undefined, 'element-master'] })
    const reason = 'O pré-requisito pede o elemento do seu Especialista em Elemento: Sangue.'
    const slot = slotOf(getProgressionStepView(master, false), 'slot-2')
    expect(slot).toMatchObject({ pending: null, needsChange: false, summary: 'Mestre em Elemento (Sangue)' })
    expect(slot.chosen!.issue).toBeNull()
    expect(slot.chosen!.element!.items.map(item => [item.value, item.checked, item.disabled ?? false, item.reason ?? null])).toEqual(
      expect.arrayContaining([['blood', true, false, null], ['death', false, true, reason], ['knowledge', false, true, reason], ['energy', false, true, reason]]),
    )

    // Noutro elemento (a ficha antiga, o Especialista trocado depois): fica marcado, com o motivo, e a seção pede a troca.
    const other = getProgressionStepView(incomplete('Mestre em Elemento com outro elemento'), false)
    const wrong = slotOf(other, 'slot-2')
    expect(wrong).toMatchObject({ pending: 'element', needsChange: true, summary: 'Mestre em Elemento (Morte)' })
    expect(wrong.chosen!.element!.needsChange).toBe(true)
    expect(wrong.chosen!.element!.items.find(item => item.value === 'death')).toMatchObject({ checked: true, reason })
    expect(wrong.chosen!.element!.items.find(item => item.value === 'blood')).toMatchObject({ checked: false })
    expect(wrong.chosen!.element!.items.find(item => item.value === 'blood')!.disabled).toBeUndefined()
    expect(other.firstPending).toBe('slot-2')

    // O Especialista sem elemento: o Mestre escolhe livre, e a pendência é a do Especialista.
    const free = getProgressionStepView({ ...master, powerParams: { ...master.powerParams, 'slot-0': [] } }, false)
    expect(slotOf(free, 'slot-2').chosen!.element!.items.every(item => !item.disabled)).toBe(true)
    expect(free.firstPending).toBe('slot-0')
  })

  it('a escolha que o poder abre em outra etapa fica numa nota, com a etapa dona', () => {
    const training = completeDraft({ class: 'specialist', nex: 30 }, { powers: ['skill-training', 'skill-training'] })
    const chosen = slotOf(getProgressionStepView(training, false), 'slot-0').chosen!
    expect(chosen.elsewhere).toMatch(/^Perícias deste treinamento: .+\. Elas se trocam na etapa Perícias\.$/)
    // As perícias que faltam são da etapa Perícias: o espaço não as cobra.
    const without = getProgressionStepView(incomplete('Treinamento sem perícias'), false)
    expect(slotOf(without, 'slot-0').chosen!.elsewhere).toBe('As 2 perícias deste treinamento se escolhem na etapa Perícias.')
    expect(slotOf(without, 'slot-0').pending).toBeNull()

    expect(slotOf(getProgressionStepView(resistTranscend(), false), 'slot-0').chosen!.elsewhere).toBe(
      'O poder paranormal deste Transcender se escolhe na etapa Poderes paranormais.',
    )
  })

  it('trocar o poder apaga o elemento, as perícias ou o poder paranormal dele: a lista do que se perde', () => {
    expect(powerLosses(elementSpecialist(), 'slot-0', 'tireless')).toEqual(['o elemento do Especialista em Elemento (Sangue)'])
    expect(powerLosses(elementSpecialist(), 'slot-0', 'element-specialist')).toEqual([])
    expect(powerLosses(resistTranscend(), 'slot-0', 'tireless')).toEqual(['o poder paranormal deste Transcender (Resistir a Elemento)'])
    const training = completeDraft({ class: 'specialist', nex: 30 }, { powers: ['skill-training'] })
    expect(powerLosses(training, 'slot-0', 'hacker')).toEqual([expect.stringMatching(/^as perícias do Treinamento em Perícia \(.+\)$/)])
    expect(powerLosses(combatant35(), 'slot-0', 'tireless')).toEqual([])
  })

  it('a Versatilidade: o 1º poder de outra trilha, a trilha de outra classe e a que falta', () => {
    const negotiator = completeDraft({ class: 'specialist', nex: 50 }, { versatility: { kind: 'trilha', trilhaId: 'negotiator' } })
    const view = getProgressionStepView(negotiator, false).versatility!
    expect(view).toMatchObject({ saved: 'trilha', summary: 'Negociador · Eloquência', counter: { chosen: 1, total: 1 }, pending: null, needsChange: false })
    expect(view.trilha!.feature!.name).toBe('NEX 10% · Eloquência')
    expect(view.savedNote).toBe('Hoje a Versatilidade dá o 1º poder da trilha Negociador. Escolher um poder troca a escolha.')
    expect(view.trilhaOptions.some(option => option.value === negotiator.trilha)).toBe(false)
    expect(view.trilhaOptions.every(option => option.features.length === 1)).toBe(true)

    const other = getProgressionStepView(incomplete('Versatilidade com trilha de outra classe'), false)
    expect(other.versatility!.trilha).toBeNull()
    expect(other.versatility!.trilhaOptions[0]).toMatchObject({
      value: 'warrior', checked: true, reason: 'É uma trilha do Combatente, não do Especialista: escolha uma da lista.',
    })
    expect(other.versatility).toMatchObject({ pending: 'issue', needsChange: true, summary: 'Guerreiro' })
    expect(other.firstPending).toBe('versatility')

    const none = getProgressionStepView(incomplete('sem a Versatilidade'), false)
    expect(none.versatility).toMatchObject({ saved: null, pending: 'pick', counter: { chosen: 0, total: 1 } })
    expect(none.firstPending).toBe('versatility')
    expect(getProgressionStepView(incomplete('Versatilidade com poder já escolhido'), false).versatility!.pending).toBe('issue')
  })

  it('a Versatilidade com a própria trilha: a tela pede outra, mesmo sem o motor cobrar', () => {
    const draft = versatilityWithMainTrilha()
    const view = getProgressionStepView(draft, false).versatility!
    const name = getTrilha(draft.trilha!)!.name
    expect(view.trilha!.sameAsMain).toBe(`${name} já é a sua trilha: a Versatilidade dá o 1º poder de uma trilha diferente da sua.`)
    expect(view.needsChange).toBe(true)
    expect(view.trilhaOptions[0]).toMatchObject({ value: draft.trilha, checked: true, reason: 'É a sua trilha: a Versatilidade dá o 1º poder de uma trilha diferente.' })
  })

  it('o que fica acima do NEX não some: a nota diz o que volta e quando', () => {
    const draft = combatant35()
    const view = getProgressionStepView({ ...draft, nex: 5 }, false)
    const names = draft.powerChoices.map(id => getPower(id!)!.name)
    expect(view.dormant).toBe(
      `Acima do seu NEX, fica guardado e volta quando ele chegar lá: a trilha ${getTrilha(draft.trilha!)!.name} (NEX 10%), `
        + `${names[0]} (NEX 15%) e ${names[1]} (NEX 30%).`,
    )
    const specialist = specialist50()
    const versatility = specialist.versatilityChoice
    if (versatility?.kind !== 'power') throw new Error('o preenchimento dá um poder à Versatilidade')
    const lowered = getProgressionStepView({ ...specialist, nex: 45 }, false)
    expect(lowered.dormant).toBe(
      `Acima do seu NEX, fica guardado e volta quando ele chegar lá: a Versatilidade com ${getPower(versatility.powerId)!.name} (NEX 50%).`,
    )
    expect(lowered.versatility).toBeNull()
    expect(getProgressionStepView(combatant35(), false).dormant).toBeNull()
  })

  it('com a Ajuda: o critério com os números da ficha, sem sugestão de trilha nem de poder', () => {
    const view = getProgressionStepView(combatant35(), true)
    expect(view.trilha!.help).toBe(
      'No NEX 35%, a trilha já dá a habilidade do NEX 10%; as outras chegam no NEX 40%, 65% e 99%. '
        + 'O livro não sugere trilha: escolha pelo que você quer fazer em jogo, que o texto de cada habilidade diz.',
    )
    expect(slotOf(view, 'slot-0').help).toBe(
      'Este poder chega no NEX 15%: o pré-requisito conta o que você tem até ali. Com o Transcender, você não ganha os 3 de Sanidade do NEX 15%.',
    )
    expect(getProgressionStepView(specialist50(), true).versatility!.help).toBe(
      'A Versatilidade dá um poder do Especialista ou o 1º poder de uma trilha do Especialista diferente da sua.',
    )
    expect(slotOf(getProgressionStepView(elementSpecialist(), true), 'slot-0').chosen!.element!.help).toMatch(
      /^O Especialista em Elemento vale nos rituais do elemento escolhido\. (Os rituais que você conhece, por elemento: .+\.|Você ainda não conhece ritual nenhum\.)$/,
    )
    // O livro não sugere: nem o destaque, nem o selo.
    for (const draft of [combatant35(), specialist50(), elementSpecialist()]) {
      expect(JSON.stringify(getProgressionStepView(draft, true))).not.toMatch(/"suggested":true/)
    }

    const off = getProgressionStepView(specialist50(), false)
    expect(off.trilha!.help).toBeNull()
    expect(off.slots.every(slot => slot.help === null)).toBe(true)
    expect(off.versatility!.help).toBeNull()
  })

  it('o "Ler" da trilha: o texto inteiro, ou só a habilidade do NEX 10% na Versatilidade', () => {
    const reading = trilhaReading('warrior')!
    expect(reading.title).toBe('Guerreiro')
    expect(reading.lines.flatMap(line => (line.label ? [line.label] : []))).toEqual([
      'NEX 10% · Técnica Letal.', 'NEX 40% · Revidar.', 'NEX 65% · Força Opressora.', 'NEX 99% · Potência Máxima.',
    ])
    expect(trilhaReading('field-medic')!.lines[1]).toEqual({ label: 'Requisito:', text: 'Treinado em Medicina.' })
    expect(trilhaReading('warrior', true)!.lines.flatMap(line => (line.label ? [line.label] : []))).toEqual(['NEX 10% · Técnica Letal.'])
    expect(trilhaReading('samurai')).toBeNull()
  })
})
