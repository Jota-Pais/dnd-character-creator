import { describe, it, expect } from 'vitest'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getCreatorStepPending, hasParanormalChoices } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { getOrigin } from '@rpg/rules/systems/ordem/utils/originUtils'
import { getParanormalPower } from '@rpg/rules/systems/ordem/utils/paranormalPowerUtils'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { getRitualById } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { completeDraft, corpus, expansionDraft, incompleteDrafts } from '@rpg/rules/test/ordemFixtures'
import { expansionReading, targetLosses } from '../expansionView'
import { paranormalReading, sourceLosses, type SourceView } from '../sourceView'
import { getParanormalStepView, type ParanormalStepView } from '../useParanormalStepView'

const CASES = new Map(incompleteDrafts())
/** Um caso do leque de fichas incompletas do motor, pelo nome. */
function incomplete(label: string): OrdemCharacterDraft {
  const draft = CASES.get(label)
  if (!draft) throw new Error(`sem o caso "${label}"`)
  return structuredClone(draft)
}

const sources = (view: ParanormalStepView) => view.sections.flatMap(section => (section.kind === 'source' ? [section.view] : []))
function sourceOf(view: ParanormalStepView, key: string): SourceView {
  const source = sources(view).find(item => item.key === key)
  if (!source) throw new Error(`sem a fonte ${key}: ${sources(view).map(item => item.key).join(', ')}`)
  return source
}
const affinityOf = (view: ParanormalStepView) => view.sections.find(section => section.kind === 'affinity')?.view ?? null

const resistTranscend = () => completeDraft(
  { class: 'combatant', nex: 15 },
  { powers: ['transcend'], paranormal: { 'slot-0': { powerId: 'resist-element', element: 'death' } } },
)
const learnRitual = () => completeDraft({ class: 'combatant', nex: 15 }, { powers: ['transcend'], paranormal: { 'slot-0': { powerId: 'learn-ritual' } } })
const cultist = () => completeDraft({ origin: 'repentant-cultist', class: 'occultist', nex: 5 })

/** A frase do motor para cada fonte, no meio das pendências dele. */
function motorPhrase(source: SourceView): string {
  if (source.key === 'origin') return 'dos Traços do Outro Lado'
  if (source.key === 'versatility') return 'do Transcender da Versatilidade'
  return `do Transcender do NEX ${source.nex}%`
}

describe('a vista da etapa Poderes paranormais', () => {
  it('o primeiro item que falta é o primeiro do motor, e há seção exatamente quando há o que escolher', () => {
    for (const draft of corpus()) {
      const view = getParanormalStepView(draft, false)
      const pending = getCreatorStepPending(draft, 'paranormal')
      const label = `${draft.class} NEX ${draft.nex}: ${pending.join(' | ') || 'nada'}`
      expect(view.firstPending !== null, label).toBe(pending.length > 0)
      expect(view.sections.length > 0, label).toBe(hasParanormalChoices(draft))
      if (view.firstPending === 'affinity') expect(pending[0], label).toBe('Escolher o elemento de afinidade')
      else if (view.firstPending) expect(pending[0], label).toContain(motorPhrase(sourceOf(view, view.firstPending)))
    }
  })

  it('a afinidade do NEX 50%: sem o elemento, ela é o que falta, e a etapa pede só ela', () => {
    const view = getParanormalStepView(incomplete('sem elemento de afinidade'), false)
    expect(view.title).toBe('Escolha a afinidade')
    expect(view.lead).toBe('No NEX 50%, você escolhe o elemento de afinidade.')
    expect(view.sections.map(section => section.kind)).toEqual(['affinity'])
    expect(view.firstPending).toBe('affinity')
    expect(affinityOf(view)).toMatchObject({
      nex: 50,
      counter: { chosen: 0, total: 1 },
      summary: undefined,
      pending: true,
      state: 'Na primeira vez que você transcender a partir do NEX 50%, a conexão com o elemento vira afinidade.',
      help: null,
    })
    expect(affinityOf(view)!.choice.items.map(item => item.value)).toEqual(expect.arrayContaining(['knowledge', 'energy', 'death', 'blood']))
    expect(affinityOf(view)!.choice.items).toHaveLength(4)
  })

  it('a afinidade escolhida: ainda conexão sem Transcender depois do NEX 50%, e ativa com ele, antes da fonte que a ativa', () => {
    const connection = affinityOf(getParanormalStepView(completeDraft({ class: 'specialist', nex: 50 }), false))!
    expect(connection).toMatchObject({ summary: 'Sangue', pending: false })
    expect(connection.state).toBe('A conexão ainda não é afinidade: ela vira afinidade na primeira vez que você transcender a partir do NEX 50%.')

    const versatility = getParanormalStepView(completeDraft({ class: 'occultist', nex: 60 }, { versatility: { kind: 'power', powerId: 'transcend' } }), false)
    expect(versatility.sections.map(section => section.kind)).toEqual(['affinity', 'source'])
    expect(affinityOf(versatility)!.state).toBe('A afinidade está ativa: veio com o Transcender da Versatilidade.')
    expect(sourceOf(versatility, 'versatility')).toMatchObject({ title: 'Transcender da Versatilidade', meta: 'NEX 50%' })

    const both = getParanormalStepView(completeDraft({ class: 'combatant', nex: 60 }, { powers: ['transcend', undefined, undefined, 'transcend'] }), false)
    expect(both.sections.map(section => (section.kind === 'source' ? section.view.key : 'affinity'))).toEqual(['slot-0', 'affinity', 'slot-3'])
    expect(affinityOf(both)!.state).toBe('A afinidade está ativa: veio com o Transcender do NEX 60%.')
    expect(both.lead).toBe(
      'Cada Transcender dá um poder paranormal. Um pré-requisito como "Morte 2" pede dois poderes de Morte escolhidos antes. '
        + 'No NEX 50%, você escolhe o elemento de afinidade.',
    )
  })

  it('o Resistir a Elemento: o elemento no resumo e no contador, e a pendência sem ele', () => {
    const view = getParanormalStepView(resistTranscend(), false)
    expect(view.title).toBe('Escolha os poderes paranormais')
    const source = sourceOf(view, 'slot-0')
    expect(source).toMatchObject({
      title: 'Transcender', meta: 'NEX 15%', nex: 15, summary: 'Resistir a Elemento (Morte)',
      counter: { chosen: 2, total: 2 }, pending: null, needsChange: false, help: null, originNote: null,
    })
    expect(source.chosen!.element).toBe('death')
    expect(source.chosen!.resist!.items.filter(item => item.checked).map(item => item.value)).toEqual(['death'])
    expect(source.chosen!.affinity).toEqual({
      text: 'Aumenta a resistência para 20.',
      received: false,
      note: 'A linha Afinidade vem na 2ª escolha deste poder, com afinidade com Morte.',
    })

    const missing = sourceOf(getParanormalStepView(incomplete('Resistir a Elemento sem elemento'), false), 'slot-0')
    expect(missing).toMatchObject({ pending: 'element', counter: { chosen: 1, total: 2 }, summary: 'Resistir a Elemento' })
    expect(missing.chosen!.affinity!.note).toBe('A linha Afinidade vem na 2ª escolha deste poder, com afinidade com o elemento dele.')
  })

  it('a fonte sem poder: a lista, com o bloqueado pelo pré-requisito de elemento e o motivo', () => {
    const view = getParanormalStepView(incomplete('Transcender sem poder'), false)
    const source = sourceOf(view, 'slot-0')
    expect(source).toMatchObject({ pending: 'pick', counter: { chosen: 0, total: 1 }, chosen: null, summary: undefined })
    expect(view.firstPending).toBe('slot-0')
    const precognition = source.options.find(option => option.value === 'precognition')!
    expect(precognition).toMatchObject({ element: 'knowledge', disabled: true, note: 'Pré-requisito: Conhecimento 1.' })
    expect(precognition.reason).toMatch(/\.$/)
    expect(precognition.line).toMatch(/^Conhecimento /)
    expect(source.options.find(option => option.value === 'learn-ritual')).toMatchObject({ element: null, disabled: false })
    expect(source.options.find(option => option.value === 'learn-ritual')!.line).toMatch(/^Geral /)
  })

  it('o poder que não vale: o desconhecido marcado na lista, o sem pré-requisito e a 2ª escolha sem afinidade', () => {
    const unknown = sourceOf(getParanormalStepView(incomplete('poder paranormal desconhecido'), false), 'slot-0')
    expect(unknown.options[0]).toMatchObject({
      value: 'telecinese', name: 'telecinese', checked: true, reason: 'O app não conhece este poder paranormal: escolha outro.',
    })
    expect(unknown).toMatchObject({ chosen: null, pending: 'pick', needsChange: true, summary: 'telecinese' })

    const prerequisite = sourceOf(getParanormalStepView(incomplete('poder paranormal sem o pré-requisito'), false), 'slot-0')
    expect(prerequisite).toMatchObject({ pending: 'issue', needsChange: true, summary: 'Precognição' })
    expect(prerequisite.chosen!.issue).toMatch(/\.$/)
    expect(prerequisite.options.find(option => option.checked)).toMatchObject({ value: 'precognition', disabled: false })

    const repeated = getParanormalStepView(incomplete('poder repetido sem afinidade'), false)
    expect(repeated.firstPending).toBe('slot-1')
    const copy = sourceOf(repeated, 'slot-1')
    expect(copy.pending).toBe('issue')
    expect(copy.chosen!.affinity).toMatchObject({
      received: false,
      note: 'É a 2ª escolha deste poder: a linha Afinidade vale quando o aviso acima se resolver.',
    })
  })

  it('o Aprender Ritual: o ritual fica na etapa Rituais, com a nota de onde e até que círculo', () => {
    const draft = learnRitual()
    const ritual = getRitualById(draft.paranormalPowerChoices['slot-0']!.ritualId!)!
    const done = sourceOf(getParanormalStepView(draft, false), 'slot-0')
    expect(done.summary).toBe(`Aprender Ritual (${ritual.name})`)
    expect(done.chosen!.ritualNote).toBe(`O ritual deste poder, ${ritual.name} (${ritual.circle}º círculo), se troca na etapa Rituais.`)
    expect(done.chosen!.affinity).toBeNull()

    const without = sourceOf(getParanormalStepView(incomplete('Aprender Ritual sem ritual'), false), 'slot-0')
    expect(without.chosen!.ritualNote).toBe(
      'O ritual deste poder se escolhe na etapa Rituais, até o 1º círculo. Até lá, ele não conta para o pré-requisito de elemento.',
    )
    // O que falta no ritual é da etapa Rituais: a fonte não o cobra aqui.
    expect(without.pending).toBeNull()
    const high = sourceOf(getParanormalStepView(incomplete('Aprender Ritual com ritual de círculo alto'), false), 'slot-0')
    expect(high.chosen!.ritualNote).toMatch(/ Na etapa Rituais: .+\.$/)
    expect(high.pending).toBeNull()
  })

  it('a origem que dá poder: o nome do poder dela no título e o texto dele em nota', () => {
    const view = getParanormalStepView(cultist(), false)
    const origin = getOrigin('repentant-cultist')!
    expect(sourceOf(view, 'origin')).toMatchObject({ title: origin.power.name, meta: 'Origem', originNote: origin.power.description })
    expect(view.lead).toBe('A origem dá um poder paranormal. Um pré-requisito como "Morte 2" pede dois poderes de Morte escolhidos antes.')
  })

  it('a Expansão de Conhecimento: o poder de outra classe no resumo, e cada forma de ele faltar ou não valer', () => {
    const done = expansionDraft()
    const target = getPower(done.paranormalPowerChoices['slot-1']!.classPowerId!)!
    const source = sourceOf(getParanormalStepView(done, false), 'slot-1')
    expect(source).toMatchObject({ summary: `Expansão de Conhecimento · ${target.name}`, pending: null, counter: { chosen: 2, total: 2 } })
    const expansion = source.chosen!.expansion!
    expect(expansion.noClass).toBe(false)
    expect(expansion.options.every(option => !getPower(option.value)!.classIds.includes('combatant'))).toBe(true)
    expect(expansion.chosen!.classes).toMatch(/^Poder do /)

    const pendingOf = (label: string) => sourceOf(getParanormalStepView(incomplete(label), false), 'slot-1')
    expect(pendingOf('Expansão sem poder de classe')).toMatchObject({ pending: 'target', counter: { chosen: 1, total: 2 }, summary: 'Expansão de Conhecimento' })
    const unknown = pendingOf('Expansão com poder de classe desconhecido')
    expect(unknown).toMatchObject({ pending: 'target', needsChange: true })
    expect(unknown.chosen!.expansion!.options[0]).toMatchObject({ value: 'voar', checked: true, reason: 'O app não conhece este poder de classe: escolha outro.' })
    const own = pendingOf('Expansão com poder da própria classe')
    expect(own).toMatchObject({ pending: 'target-issue', needsChange: true })
    expect(own.chosen!.expansion!.chosen!.issue).toBe('A Expansão de Conhecimento só ensina poder de outra classe.')
    expect(own.chosen!.expansion!.options[0]).toMatchObject({
      value: 'tireless', checked: true,
      reason: 'É um poder do Combatente, a sua classe: a Expansão de Conhecimento só ensina poder de outra classe.',
    })
    expect(pendingOf('Expansão com poder sem o pré-requisito').pending).toBe('target-issue')
    expect(pendingOf('Expansão com Especialista em Elemento sem elemento')).toMatchObject({ pending: 'target-element', counter: { chosen: 2, total: 3 } })
    // Dois elementos (a ficha mexida) passam da conta: o contador diz "desmarque".
    expect(pendingOf('Expansão com Especialista em Elemento e dois elementos')).toMatchObject({ pending: 'target-element', counter: { chosen: 4, total: 3 } })
    // O pré-requisito da própria Expansão (um poder de Conhecimento antes) é aviso do poder, não do ensinado.
    expect(pendingOf('Expansão sem um poder de Conhecimento antes').pending).toBe('issue')

    const element = sourceOf(getParanormalStepView(expansionDraft({ classPowerId: 'element-specialist', classPowerParams: ['blood'] }), false), 'slot-1')
    expect(element).toMatchObject({ summary: 'Expansão de Conhecimento · Especialista em Elemento (Sangue)', pending: null, counter: { chosen: 3, total: 3 } })
  })

  it('trocar o poder ou o poder ensinado apaga o que se escolheu dentro dele: a lista do que se perde', () => {
    expect(sourceLosses({ powerId: 'resist-element', element: 'death' }, 'fortunate')).toEqual(['o elemento de Resistir a Elemento (Morte)'])
    expect(sourceLosses({ powerId: 'resist-element', element: 'death' }, 'resist-element')).toEqual([])
    expect(sourceLosses(undefined, 'fortunate')).toEqual([])
    expect(sourceLosses({ powerId: 'knowledge-expansion', classPowerId: 'element-specialist', classPowerParams: ['blood'] }, 'fortunate')).toEqual([
      'o poder de classe da Expansão de Conhecimento (Especialista em Elemento)',
      'o elemento do Especialista em Elemento (Sangue)',
    ])
    const ritualId = learnRitual().paranormalPowerChoices['slot-0']!.ritualId!
    expect(sourceLosses({ powerId: 'learn-ritual', ritualId }, 'fortunate')).toEqual([`o ritual do Aprender Ritual (${getRitualById(ritualId)!.name})`])

    const taught = { powerId: 'knowledge-expansion', classPowerId: 'element-specialist', classPowerParams: ['blood'] }
    expect(targetLosses(taught, 'hacker')).toEqual(['o elemento do Especialista em Elemento (Sangue)'])
    expect(targetLosses(taught, 'element-specialist')).toEqual([])
  })

  it('o "Ler": o elemento, o pré-requisito, o texto e a linha Afinidade; no poder de outra classe, a classe dona', () => {
    const resist = paranormalReading('resist-element')!
    expect(resist.title).toBe('Resistir a Elemento')
    expect(resist.lines).toEqual([
      { text: getParanormalPower('resist-element')!.description },
      { label: 'Afinidade:', text: 'Aumenta a resistência para 20.' },
    ])
    expect(paranormalReading('precognition')!.lines.slice(0, 2)).toEqual([
      { label: 'Elemento:', element: 'knowledge' },
      { label: 'Pré-requisito:', text: 'Conhecimento 1.' },
    ])
    expect(paranormalReading('telecinese')).toBeNull()
    expect(expansionReading('element-specialist')!.lines[0]).toEqual({ label: 'Classe:', text: 'Poder do Ocultista.' })
  })

  it('nada some em silêncio: o poder guardado acima do NEX, sem o Transcender ou de outra origem fica numa nota', () => {
    const above = getParanormalStepView({ ...resistTranscend(), nex: 10 }, false)
    expect(above.sections).toEqual([])
    expect(above.title).toBe('Escolha os poderes paranormais')
    expect(above.empty).toBe(
      'Nenhum poder paranormal para escolher: ele vem do Transcender, na etapa Trilha e poderes, ou da origem Cultista Arrependido.',
    )
    expect(above.dormant).toBe('Acima do seu NEX, fica guardado e volta quando ele chegar lá: Resistir a Elemento (NEX 15%).')

    const replaced = getParanormalStepView({ ...resistTranscend(), powerChoices: ['tireless'] }, false)
    expect(replaced.dormant).toBe('Fica guardado e volta com o Transcender no lugar dele: Resistir a Elemento (NEX 15%).')

    const draft = cultist()
    const stored = getParanormalPower(draft.paranormalPowerChoices.origin!.powerId)!.name
    expect(getParanormalStepView({ ...draft, origin: 'academic' }, false).dormant).toBe(
      `Fica guardado e volta com a origem Cultista Arrependido: ${stored} (origem).`,
    )
    expect(getParanormalStepView(resistTranscend(), false).dormant).toBeNull()
  })

  it('com a Ajuda: o que o pré-requisito conta, o custo do Transcender e o que a afinidade dá, sem sugestão', () => {
    const resist = sourceOf(getParanormalStepView(resistTranscend(), true), 'slot-0')
    expect(resist.help).toBe(
      'Este poder chega no NEX 15%, e o pré-requisito de elemento conta os poderes paranormais escolhidos antes dele: por enquanto, nenhum. '
        + 'Com o Transcender, você não ganha os 3 de Sanidade do NEX 15%. '
        + 'O livro não sugere poder: escolha pelo que você quer fazer em jogo, que o texto de cada um diz.',
    )
    expect(resist.chosen!.resist!.help).toBe(
      'Resistência 10 contra o elemento escolhido, e o poder conta como um poder dele no pré-requisito dos poderes seguintes.',
    )
    expect(sourceOf(getParanormalStepView(expansionDraft(), true), 'slot-1').help).toMatch(
      /^Este poder chega no NEX 30%, e o pré-requisito de elemento conta os poderes paranormais escolhidos antes dele: Conhecimento 1\. /,
    )
    // A origem não custa Sanidade: sem a frase do Transcender.
    expect(sourceOf(getParanormalStepView(cultist(), true), 'origin').help).not.toMatch(/Sanidade/)

    const affinity = affinityOf(getParanormalStepView(completeDraft({ class: 'specialist', nex: 50 }), true))!
    expect(affinity.help).toMatch(/^A afinidade \(p\. 114\) dispensa os componentes ritualísticos /)
    for (const pair of ['o de Conhecimento é Sangue', 'o de Energia é Conhecimento', 'o de Morte é Energia', 'o de Sangue é Morte']) {
      expect(affinity.help).toContain(pair)
    }
    expect(affinity.help).toMatch(/O livro não sugere elemento: a conta acima é o que a ficha já tem de cada um\.$/)
    for (const draft of [resistTranscend(), expansionDraft(), completeDraft({ class: 'specialist', nex: 50 })]) {
      expect(JSON.stringify(getParanormalStepView(draft, true))).not.toMatch(/"suggested":true/)
    }
  })
})
