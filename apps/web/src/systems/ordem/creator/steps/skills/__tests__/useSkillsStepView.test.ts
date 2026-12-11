import { describe, it, expect } from 'vitest'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getCreatorStepPending } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { completeDraft, completeDrafts, incompleteDrafts, ordemDraft } from '@rpg/rules/test/ordemFixtures'
import type { SkillGroup } from '../skillGroups'
import { patchDraft } from '../skillPatch'
import { getSkillsStepView, type SkillsStepView } from '../useSkillsStepView'

const keys = (view: SkillsStepView) => view.groups.map(group => group.key)
const groupOf = (view: SkillsStepView, key: string): SkillGroup => {
  const group = view.groups.find(item => item.key === key)
  if (!group) throw new Error(`sem o grupo ${key}: ${keys(view).join(', ')}`)
  return group
}
const option = (group: SkillGroup, value: string) => group.options.find(item => item.value === value)
const names = (group: SkillGroup) => group.options.map(item => item.name)

const combatant5 = () => completeDraft({ class: 'combatant', nex: 5 })
const specialist5 = () => completeDraft({ class: 'specialist', nex: 5 })
const combatant35 = () => completeDraft({ class: 'combatant', nex: 35 })
const training30 = () => completeDraft({ class: 'specialist', nex: 30 }, { powers: ['skill-training', 'skill-training'] })

describe('a vista da etapa Perícias', () => {
  it('ficha em branco: diz o que falta, com o caminho até a origem, e não tem escolha', () => {
    const view = getSkillsStepView(ordemDraft(), false)
    expect(view.missing).toEqual({ step: 'origin', title: 'Falta escolher a origem e a classe.', button: 'Escolher a origem' })
    expect(view.groups).toEqual([])
    expect(view.had).toEqual([])
    expect(view.conditional).toBeNull()
    expect(view.help).toBeNull()
    expect(view.firstPending).toBeNull()
  })

  it('a origem ou a classe desconhecida pede a troca', () => {
    const view = getSkillsStepView({ ...combatant5(), origin: 'pirata' }, false)
    expect(view.missing).toEqual({ step: 'origin', title: 'Falta trocar a origem desconhecida (pirata).', button: 'Trocar a origem' })
    // Sem a origem, a classe continua com as escolhas dela, que o motor cobra aqui.
    expect(keys(view)).toEqual(['group:0', 'group:1', 'free'])
  })

  it('ficha completa do Combatente: o fixo em texto e cada escolha feita, sem pendência', () => {
    const view = getSkillsStepView(combatant5(), false)
    expect(view.missing).toBeNull()
    expect(view.had).toEqual([{ label: 'Perícias', value: 'Ciências e Investigação (Acadêmico)' }])
    expect(view.groups.map(group => group.title)).toEqual([
      'Luta ou Pontaria (Combatente)', 'Fortitude ou Reflexos (Combatente)', 'Perícias livres (Combatente)',
    ])
    expect(view.groups.map(group => group.counter)).toEqual([{ chosen: 1, total: 1 }, { chosen: 1, total: 1 }, { chosen: 3, total: 3 }])
    expect(view.groups.some(group => group.pending || group.needsChange)).toBe(false)
    expect(view.firstPending).toBeNull()
    const lutaOuPontaria = groupOf(view, 'group:0')
    expect(lutaOuPontaria.kind).toBe('radio')
    expect(names(lutaOuPontaria)).toEqual(['Luta', 'Pontaria'])
    const free = groupOf(view, 'free')
    expect(free.kind).toBe('checkbox')
    expect(free.description).toBe('Escolha 3 perícias: 1 da classe e 2 do Intelecto.')
    expect(free.summary).toBe('Acrobacia, Adestramento e Artes')
    expect(free.limitReason).toBe('Já são 3: desmarque uma para trocar.')
    expect(free.hidden).toBe(
      'Ciências e Investigação não aparecem: já vêm da origem Acadêmico. Luta não aparece: já vem da escolha Luta ou Pontaria. '
        + 'Fortitude não aparece: já vem da escolha Fortitude ou Reflexos.',
    )
  })

  it('as fixas da classe e a que repete a origem, que vira mais uma livre', () => {
    const occultist = getSkillsStepView(completeDraft({ class: 'occultist', nex: 5 }), false)
    expect(occultist.had).toEqual([{ label: 'Perícias', value: 'Ciências e Investigação (Acadêmico); Ocultismo e Vontade (Ocultista)' }])
    expect(groupOf(occultist, 'free').hidden).toContain('Ocultismo e Vontade não aparecem: já vêm da classe Ocultista.')
    const cultist = getSkillsStepView(completeDraft({ origin: 'repentant-cultist', class: 'occultist', nex: 5 }), false)
    expect(groupOf(cultist, 'free').description).toBe('Escolha 6 perícias: 3 da classe, 2 do Intelecto e 1 da perícia fixa que a origem já dá.')
    // O Intelecto aumentado no NEX 80% dá mais uma (p. 15), como no motor.
    const raised = getSkillsStepView(completeDraft({ class: 'combatant', nex: 80 }), false)
    expect(groupOf(raised, 'free').description).toBe('Escolha 4 perícias: 1 da classe e 3 do Intelecto.')
  })

  it('o Amnésico: as 2 do Mestre, cobradas mesmo sem a classe', () => {
    const done = completeDraft({ origin: 'amnesiac', class: 'specialist', nex: 35 })
    const view = getSkillsStepView(done, false)
    const origin = groupOf(view, 'origin')
    expect(origin.title).toBe('Amnésico: escolha do Mestre')
    expect(origin.counter).toEqual({ chosen: 2, total: 2 })
    expect(origin.summary).toBe('Furtividade e Percepção')
    expect(origin.options).toHaveLength(28)
    expect(view.had).toEqual([])
    expect(groupOf(view, 'free').hidden).toContain('Furtividade e Percepção não aparecem: já vêm da origem Amnésico.')

    const blank: OrdemCharacterDraft = { ...done, originGmSkillChoices: [] }
    expect(getSkillsStepView(blank, false).firstPending).toBe('origin')
    const noClass = getSkillsStepView({ ...blank, class: null }, false)
    expect(noClass.missing).toEqual({ step: 'class', title: 'Falta escolher a classe.', button: 'Escolher a classe' })
    expect(keys(noClass)).toEqual(['origin'])
    expect(noClass.firstPending).toBe('origin')
  })

  it('o Perito do Especialista, com a marcada que não vale', () => {
    const draft = specialist5()
    const expert = groupOf(getSkillsStepView(draft, false), 'expert')
    expect(expert.title).toBe('Perito (Especialista)')
    expect(expert.description).toBe(
      'Escolha 2 perícias treinadas, exceto Luta e Pontaria: no teste delas, você pode gastar 2 PE para somar +1d6. O dado cresce com o NEX.',
    )
    expect(expert.counter).toEqual({ chosen: 2, total: 2 })
    expect(expert.summary).toBe('Ciências e Investigação')
    expect(names(expert)).not.toContain('Pilotagem')

    const fighting = groupOf(getSkillsStepView({ ...draft, expertSkillChoices: ['science', 'fighting'] }, false), 'expert')
    expect(fighting.needsChange).toBe(true)
    expect(fighting.pending).toBe(true)
    expect(option(fighting, 'fighting')).toMatchObject({ checked: true, reason: 'Luta e Pontaria não valem no Perito: troque por outra.' })
    const untrained = groupOf(getSkillsStepView({ ...draft, expertSkillChoices: ['science', 'piloting'] }, false), 'expert')
    expect(option(untrained, 'piloting')?.reason).toBe('Pilotagem não é uma perícia treinada: troque por outra.')
    // Com as duas válidas, a inválida a mais continua marcada, com o motivo, e pende (p. 28, M11).
    const extra = getSkillsStepView({ ...draft, expertSkillChoices: ['science', 'investigation', 'fighting'] }, false)
    expect(option(groupOf(extra, 'expert'), 'fighting')).toMatchObject({ checked: true, reason: 'Luta e Pontaria não valem no Perito: troque por outra.' })
    expect(groupOf(extra, 'expert').pending).toBe(true)
    expect(extra.firstPending).toBe('expert')
    const twice = groupOf(getSkillsStepView({ ...draft, expertSkillChoices: ['science', 'science'] }, false), 'expert')
    expect(option(twice, 'science')?.reason).toBe('Ciências está marcada duas vezes: troque por outra.')
    expect(twice.pending).toBe(true)
  })

  it('as escolhas de grupo que a classe não tem, só para desmarcar', () => {
    const view = getSkillsStepView({ ...specialist5(), classChoiceGroupPicks: ['fighting'] }, false)
    const extra = groupOf(view, 'group:extra')
    expect(extra.title).toBe('Perícias de grupo a mais (Especialista)')
    expect(extra.counter).toEqual({ chosen: 1, total: 0 })
    expect(extra.pending).toBe(true)
    expect(option(extra, 'fighting')?.reason).toBe('Não vale na classe Especialista: desmarque.')
    expect(extra.patch([])).toEqual({ to: 'groupPicks', picks: [] })
  })

  it('o grupo marcado com o que a origem já dá fica, com o motivo', () => {
    const brawler = completeDraft({ origin: 'brawler', class: 'combatant', nex: 5 })
    const view = getSkillsStepView({ ...brawler, classChoiceGroupPicks: ['fighting', 'fortitude'] }, false)
    const group = groupOf(view, 'group:0')
    expect(names(group)).toEqual(['Luta', 'Pontaria'])
    expect(option(group, 'fighting')).toMatchObject({ checked: true, reason: 'Luta já vem da origem Lutador: troque por outra.' })
    expect(group.needsChange).toBe(true)
    // O motor cobra a repetida (p. 22, M8 da sexta auditoria): a escolha pende.
    expect(group.pending).toBe(true)
    expect(view.firstPending).toBe('group:0')
    expect(groupOf(view, 'group:1').hidden).toBe('Reflexos não aparece: já vem da origem Lutador.')
  })

  it('o Amnésico com Luta e Pontaria: o grupo da classe vira escolha livre (p. 22, M36)', () => {
    const draft = completeDraft({ origin: 'amnesiac', originGmSkillChoices: ['fighting', 'aim'], class: 'combatant', nex: 5 })
    const view = getSkillsStepView({ ...draft, classChoiceGroupPicks: [null, 'fortitude'] }, false)
    const group = groupOf(view, 'group:0')
    expect(group.title).toBe('Luta ou Pontaria (Combatente)')
    expect(group.description).toBe('A classe Combatente treina Luta ou Pontaria, e você já tem as duas: escolha 1 outra perícia.')
    expect(group.kind).toBe('radio')
    expect(names(group)).toContain('Crime')
    expect(names(group)).not.toContain('Luta')
    expect(names(group)).not.toContain('Fortitude')
    expect(group.hidden).toBe(
      'Luta e Pontaria não aparecem: já vêm da origem Amnésico. Fortitude não aparece: já vem da escolha Fortitude ou Reflexos.',
    )
    expect(group.pending).toBe(true)
    expect(view.firstPending).toBe('group:0')
    expect(patchDraft(draft, group.patch(['crime'])).classChoiceGroupPicks[0]).toBe('crime')

    const done = getSkillsStepView({ ...draft, classChoiceGroupPicks: ['crime', 'fortitude'] }, false)
    expect(groupOf(done, 'group:0').pending).toBe(false)
    expect(groupOf(done, 'group:0').summary).toBe('Crime')
    // O outro grupo não oferece a escolhida no aberto.
    const other = groupOf(getSkillsStepView({ ...draft, classChoiceGroupPicks: ['fortitude', null] }, false), 'group:1')
    expect(names(other)).toEqual(['Reflexos'])
  })

  it('a livre marcada duas vezes ou desconhecida e a do Amnésico repetida pendem, com o motivo (M8)', () => {
    const view = getSkillsStepView({ ...combatant5(), classFreeSkillChoices: ['arts', 'arts', 'alquimia'] }, false)
    const free = groupOf(view, 'free')
    expect(option(free, 'arts')).toMatchObject({ checked: true, reason: 'Artes está marcada duas vezes: troque por outra.' })
    expect(option(free, 'alquimia')).toMatchObject({ checked: true, reason: 'Perícia desconhecida (alquimia): troque por outra.' })
    expect(free.needsChange).toBe(true)
    expect(free.pending).toBe(true)
    expect(view.firstPending).toBe('free')
    const fromGroup = groupOf(getSkillsStepView({ ...combatant5(), classFreeSkillChoices: ['fighting', 'arts', 'crime'] }, false), 'free')
    expect(option(fromGroup, 'fighting')?.reason).toBe('Luta já vem da escolha Luta ou Pontaria: troque por outra.')

    const amnesiac = completeDraft({ origin: 'amnesiac', class: 'specialist', nex: 5 })
    const twice = getSkillsStepView({ ...amnesiac, originGmSkillChoices: ['stealth', 'stealth'] }, false)
    const origin = groupOf(twice, 'origin')
    expect(option(origin, 'stealth')).toMatchObject({ checked: true, reason: 'Furtividade está marcada duas vezes: troque por outra.' })
    expect(origin.pending).toBe(true)
    expect(twice.firstPending).toBe('origin')
    const unknown = groupOf(getSkillsStepView({ ...amnesiac, originGmSkillChoices: ['stealth', 'alquimia'] }, false), 'origin')
    expect(option(unknown, 'alquimia')?.reason).toBe('Perícia desconhecida (alquimia): troque por outra.')
  })

  it('os Graus de Treinamento do NEX 35% e 70%', () => {
    const view = getSkillsStepView(combatant35(), false)
    const grade = groupOf(view, 'grade:0')
    expect(grade.title).toBe('Grau de Treinamento, NEX 35%')
    expect(grade.description).toBe(
      'Escolha 3 perícias treinadas para subir um grau, de treinado para veterano ou de veterano para expert (1 da classe e 2 do Intelecto).',
    )
    expect(grade.counter).toEqual({ chosen: 3, total: 3 })
    expect(names(grade)).toEqual(['Acrobacia', 'Adestramento', 'Artes', 'Ciências', 'Fortitude', 'Investigação', 'Luta'])
    // O Intelecto de agora, com o aumento do NEX 80% (decisão do dono de 2026-12-10), como no motor.
    const raised = groupOf(getSkillsStepView(completeDraft({ class: 'combatant', nex: 80 }), false), 'grade:0')
    expect(raised.description).toBe(
      'Escolha 4 perícias treinadas para subir um grau, de treinado para veterano ou de veterano para expert (1 da classe e 3 do Intelecto).',
    )
    expect(keys(getSkillsStepView(completeDraft({ class: 'combatant', nex: 70 }), false))).toEqual([
      'group:0', 'group:1', 'free', 'grade:0', 'grade:1',
    ])

    const empty = getSkillsStepView({ ...combatant35(), skillGradeChoices: [] }, false)
    expect(groupOf(empty, 'grade:0').counter).toEqual({ chosen: 0, total: 3 })
    expect(empty.firstPending).toBe('grade:0')
    // A marcada que o grau não sobe fica, com o motivo, e pende (p. 26, M9).
    const untrained = groupOf(getSkillsStepView({ ...combatant35(), skillGradeChoices: [['science', 'investigation', 'piloting']] }, false), 'grade:0')
    expect(option(untrained, 'piloting')?.reason).toBe('Pilotagem não é uma perícia treinada: troque por outra.')
    expect(untrained.pending).toBe(true)
    const twice = groupOf(getSkillsStepView({ ...combatant35(), skillGradeChoices: [['science', 'science', 'fighting']] }, false), 'grade:0')
    expect(option(twice, 'science')?.reason).toBe('Ciências está marcada duas vezes: troque por outra.')
    // No NEX 70%, a que o grau do 35% fez veterana sobe para expert; a expert não aparece mais.
    const at70 = completeDraft({ class: 'combatant', nex: 70 })
    expect(names(groupOf(getSkillsStepView(at70, false), 'grade:1'))).toContain('Ciências')
  })

  it('o Treinamento em Perícia de cada espaço, na ordem do NEX', () => {
    const view = getSkillsStepView(training30(), false)
    expect(keys(view)).toEqual(['free', 'expert', 'power:slot-0', 'power:slot-1'])
    const first = groupOf(view, 'power:slot-0')
    expect(first.title).toBe('Treinamento em Perícia (NEX 15%)')
    expect(first.description).toMatch(/^Escolha duas perícias\. Você se torna treinado nelas\./)
    expect(first.counter).toEqual({ chosen: 2, total: 2 })
    expect(first.summary).toBe('Furtividade e Iniciativa')
    // O poder do NEX 15% só treina a destreinada: a treinada sobe só no espaço do NEX 35% em diante (M34).
    expect(names(first)).not.toContain('Ciências')
    expect(first.hidden).toBe('Só aparecem as perícias que o poder pode treinar ou subir de grau no NEX 15%.')
    expect(first.patch(['stealth'])).toEqual({ to: 'power', key: 'slot-0', skills: ['stealth'] })
    const at35 = completeDraft({ class: 'specialist', nex: 35 }, { powers: ['skill-training'] })
    expect(names(groupOf(getSkillsStepView({ ...at35, skillGradeChoices: [] }, false), 'power:slot-0'))).not.toContain('Ciências')
    // A marcada que o poder não sobe fica, com o motivo, e pende.
    const early = groupOf(getSkillsStepView({ ...at35, powerParams: { 'slot-0': ['stealth', 'science'] } }, false), 'power:slot-0')
    expect(option(early, 'science')).toMatchObject({
      checked: true, reason: 'Ciências já é treinada, e este poder só a sobe a partir do NEX 35%: troque por outra.',
    })
    expect(early.pending).toBe(true)

    // No espaço do NEX 45%, a treinada sobe (Ciências, da origem); a que o Grau de Treinamento do
    // NEX 35% fez veterana, só num espaço do NEX 70% em diante.
    const at45 = completeDraft({ class: 'specialist', nex: 45 }, { powers: [undefined, undefined, 'skill-training'] })
    expect(names(groupOf(getSkillsStepView({ ...at45, skillGradeChoices: [[]] }, false), 'power:slot-2'))).toContain('Ciências')
    expect(names(groupOf(getSkillsStepView({ ...at45, skillGradeChoices: [['science']] }, false), 'power:slot-2'))).not.toContain('Ciências')
    // A ordem da tela é a do NEX; o "Resolver agora" segue a das pendências do motor (os graus antes).
    const both = getSkillsStepView({ ...at35, skillGradeChoices: [], powerParams: { ...at35.powerParams, 'slot-0': [] } }, false)
    expect(keys(both)).toEqual(['free', 'expert', 'power:slot-0', 'grade:0'])
    expect(both.firstPending).toBe('grade:0')

    const versatility = completeDraft({ class: 'specialist', nex: 50 }, { versatility: { kind: 'power', powerId: 'skill-training' } })
    expect(groupOf(getSkillsStepView(versatility, false), 'power:versatility').title).toBe('Treinamento em Perícia (Versatilidade)')
  })

  it('com a Ajuda: a regra, o teste de cada perícia com a escolha e o destaque', () => {
    const view = getSkillsStepView(combatant5(), true)
    expect(view.help).toMatch(/^No teste de perícia, você rola 1d20 por ponto do atributo dela, fica com o melhor e soma o bônus da perícia: treinado \+5, veterano \+10 e expert \+15/)
    expect(groupOf(view, 'group:0').options.map(item => [item.name, item.check, item.suggested])).toEqual([
      ['Luta', '1d20 +5', false],
      ['Pontaria', '2d20 +5', true],
    ])
    // Empate nos dados e no bônus: nada se destaca.
    expect(groupOf(view, 'group:1').options.map(item => item.suggested)).toEqual([false, false])
    // No grau, o número já tem o grau novo.
    const grade = groupOf(getSkillsStepView(combatant35(), true), 'grade:0')
    expect(option(grade, 'science')?.check).toBe('2d20 +10')
    expect(option(grade, 'acrobatics')?.check).toBe('2d20 +10')

    const scattered = getSkillsStepView({ ...combatant5(), attributes: { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 1 } }, true)
    expect(scattered.help).toMatch(/Distribua os atributos antes, e a Ajuda mostra o teste de cada perícia\.$/)
    expect(scattered.groups.flatMap(group => group.options).every(item => item.check === null && !item.suggested)).toBe(true)
  })

  it('os bônus que valem só numa situação, nas palavras do motor', () => {
    const view = getSkillsStepView(completeDraft({ origin: 'religious', class: 'combatant', nex: 5 }), false)
    expect(view.conditional).toBe('Bônus só em algumas situações: Religião +5 (Acalentar, para acalmar).')
  })

  it('cobra o mesmo que o motor: há escolha que falta se, e só se, a etapa tem pendência', () => {
    const cases: [string, OrdemCharacterDraft][] = [
      ...completeDrafts().map((draft, index): [string, OrdemCharacterDraft] => [`completa ${index}`, draft]),
      ...incompleteDrafts(),
    ]
    for (const [label, draft] of cases) {
      const pending = getCreatorStepPending(draft, 'skills')
      expect(getSkillsStepView(draft, false).firstPending !== null, `${label}: ${pending.join(' | ')}`).toBe(pending.length > 0)
    }
  })

  it('o que cada escolha grava, sem o store', () => {
    const view = getSkillsStepView(combatant35(), false)
    const draft = combatant35()
    expect(patchDraft(draft, groupOf(view, 'group:0').patch(['aim'])).classChoiceGroupPicks).toEqual(['aim', 'fortitude'])
    expect(patchDraft(draft, groupOf(view, 'grade:0').patch(['fighting'])).skillGradeChoices).toEqual([['fighting']])
    expect(groupOf(view, 'free').patch(['crime'])).toEqual({ to: 'free', skills: ['crime'] })
  })
})
