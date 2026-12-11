import { describe, it, expect } from 'vitest'
import { WIZARD_STEPS, type OrdemCharacterDraft } from '../../types/character'
import { isStepComplete } from '../draftValidation'
import { getTrilha } from '../trilhaUtils'
import { RITUALS } from '../ritualUtils'
import {
  CREATOR_STEPS, CREATOR_STEP_AREAS, CREATOR_STEP_LABELS, DRAFT_AREAS, getAreaPending, getCreatorMissingSteps, getCreatorPending,
  getCreatorStepPending, getCreatorSteps, getResumeStep, hasParanormalChoices, hasProgressionChoices, hasRitualChoices,
  isCreatorStepComplete, isCreatorStepDone, toCreatorStep,
} from '../creatorSteps'
import { completeDraft, completeDrafts, corpus, expansionDraft, incompleteDrafts, ordemDraft, ritualOfCircle } from '../../../../test/ordemFixtures'

/**
 * Os verbos com que uma tarefa pode começar. A tela mostra a tarefa assim na lista do que falta, e
 * com a inicial minúscula depois de "Falta:" e do nome da etapa: começar por verbo é o que deixa
 * as duas formas certas. Verbo novo entra aqui.
 */
const VERBS = ['Dar', 'Deixar', 'Desmarcar', 'Distribuir', 'Escolher', 'Remover', 'Tirar', 'Trocar']

function edit(base: OrdemCharacterDraft, change: (d: OrdemCharacterDraft) => void): OrdemCharacterDraft {
  const d = structuredClone(base)
  change(d)
  return d
}

describe('as etapas do criador do Ordem', () => {
  it('a ordem do dono: nome e NEX, Atributos antes da Origem, e a Revisão no fim', () => {
    expect(CREATOR_STEPS).toEqual(['name', 'attributes', 'origin', 'class', 'skills', 'progression', 'paranormal', 'rituals', 'equipment', 'review'])
    expect(CREATOR_STEPS.map(step => CREATOR_STEP_LABELS[step])).toEqual([
      'Nome e NEX', 'Atributos', 'Origem', 'Classe', 'Perícias', 'Trilha e poderes', 'Poderes paranormais', 'Rituais',
      'Equipamento e patente', 'Revisão',
    ])
  })

  it('a etapa guardada na ficha abre nela mesma, e a desconhecida no começo', () => {
    for (const step of WIZARD_STEPS) expect(toCreatorStep(step)).toBe(step)
    expect(toCreatorStep('qualquer')).toBe('name')
  })

  it('toda área do draft manda pendência a alguma etapa, e a Revisão não tem pendência própria', () => {
    const listed = new Set(Object.values(CREATOR_STEP_AREAS).flat())
    expect([...listed].sort()).toEqual([...DRAFT_AREAS].sort())
    expect(CREATOR_STEP_AREAS.review).toEqual([])
  })
})

describe('o leque de fichas', () => {
  it('as fichas completas passam em todas as áreas do validador', () => {
    for (const [i, d] of completeDrafts().entries()) {
      for (const area of DRAFT_AREAS) expect(isStepComplete(d, area), `#${i} ${d.class} NEX ${d.nex}: ${area}`).toBe(true)
    }
  })

  it('cada caso incompleto reprova em alguma área', () => {
    for (const [label, d] of incompleteDrafts()) expect(DRAFT_AREAS.some(area => !isStepComplete(d, area)), label).toBe(true)
  })
})

describe('pendências × isStepComplete (cobertura)', () => {
  const drafts = corpus()

  it('cada área fica sem pendência exatamente quando o validador de hoje a aprova', () => {
    for (const [i, d] of drafts.entries()) {
      for (const area of DRAFT_AREAS) {
        const pending = getAreaPending(d, area)
        expect(pending.length === 0, `draft #${i} (${d.class ?? '-'} NEX ${d.nex}) área ${area}: ${pending.map(p => p.text).join(' | ')}`)
          .toBe(isStepComplete(d, area))
      }
    }
  })

  it('a ficha conclui exatamente quando a Revisão do validador de hoje aprova', () => {
    for (const [i, d] of drafts.entries()) {
      expect(getCreatorPending(d).length === 0, `draft #${i}`).toBe(isStepComplete(d, 'review'))
      expect(getCreatorMissingSteps(d).length === 0, `draft #${i}`).toBe(isStepComplete(d, 'review'))
    }
  })

  it('cada pendência vai a uma etapa que lista a área dela, e nenhuma se perde no caminho', () => {
    for (const [i, d] of drafts.entries()) {
      const fromAreas = new Set<string>()
      for (const area of DRAFT_AREAS) {
        for (const p of getAreaPending(d, area)) {
          expect(CREATOR_STEP_AREAS[p.step], `draft #${i}: "${p.text}" (área ${area})`).toContain(area)
          fromAreas.add(`${p.step}: ${p.text}`)
        }
      }
      expect(new Set(getCreatorPending(d).map(p => `${p.step}: ${p.text}`))).toEqual(fromAreas)
    }
  })

  it('toda tarefa começa por um verbo no infinitivo, sem símbolo nem ponto final', () => {
    const texts = new Set(drafts.flatMap(d => DRAFT_AREAS.flatMap(area => getAreaPending(d, area).map(p => p.text))))
    expect(texts.size).toBeGreaterThan(50)
    for (const text of texts) {
      expect(VERBS, text).toContain(text.split(' ')[0])
      expect(text, text).not.toMatch(/⚠|\.$|\s{2}|\s[:,]/)
    }
  })

  it('a etapa com pendência nunca fica escondida', () => {
    for (const [i, d] of drafts.entries()) {
      const steps = getCreatorSteps(d)
      for (const p of getCreatorPending(d)) expect(steps, `draft #${i}: ${p.text}`).toContain(p.step)
    }
  })
})

describe('o poder guardado acima do NEX', () => {
  // M4 da sexta auditoria: a escolha fica guardada, dormente, como as outras, e ninguém a cobra.
  it('não vira pendência, e o validador também não o cobra', () => {
    // O espaço do NEX 30% ainda não chegou: o Treinamento em Perícia nele fica guardado, sem perícias.
    const slot = edit(completeDraft({ class: 'combatant', nex: 15 }), d => { d.powerChoices[1] = 'skill-training' })
    expect(getAreaPending(slot, 'progression')).toEqual([])
    expect(isStepComplete(slot, 'progression')).toBe(true)
    // A Versatilidade só chega no NEX 50%.
    const versatility = edit(completeDraft({ class: 'combatant', nex: 45 }), d => {
      d.versatilityChoice = { kind: 'power', powerId: 'skill-training' }
    })
    expect(getAreaPending(versatility, 'progression')).toEqual([])
    expect(isStepComplete(versatility, 'progression')).toBe(true)
  })
})

describe('o que falta em cada etapa', () => {
  it('ficha em branco: nome, atributos, origem e classe', () => {
    expect(getCreatorPending(ordemDraft())).toEqual([
      { step: 'name', text: 'Dar um nome ao personagem' },
      { step: 'attributes', text: 'Distribuir os 4 pontos de atributo' },
      { step: 'origin', text: 'Escolher a origem' },
      { step: 'class', text: 'Escolher a classe' },
    ])
    expect(getCreatorPending(completeDraft({ class: 'occultist', nex: 99 }))).toEqual([])
  })

  it('Atributos: os pontos, os zeros, o teto e os aumentos do NEX', () => {
    const base = completeDraft({ class: 'combatant', nex: 5 })
    const pending = (attributes: OrdemCharacterDraft['attributes']) => getCreatorStepPending({ ...base, attributes }, 'attributes')
    expect(pending({ agility: 2, strength: 1, intellect: 2, presence: 2, vigor: 1 })).toEqual(['Distribuir mais 1 ponto de atributo'])
    expect(pending({ agility: 3, strength: 1, intellect: 2, presence: 2, vigor: 2 })).toEqual(['Tirar 1 ponto dos atributos, que passaram do total'])
    expect(pending({ agility: 0, strength: 0, intellect: 3, presence: 3, vigor: 3 })).toEqual(['Deixar só um atributo em 0: hoje são 2 (Agilidade e Força)'])
    expect(pending({ agility: 4, strength: 0, intellect: 2, presence: 2, vigor: 1 })).toEqual(['Deixar Agilidade entre 0 e 3'])

    const nex50 = edit(completeDraft({ class: 'occultist', nex: 50 }), d => { d.attributeIncreaseChoices = [] })
    expect(getCreatorStepPending(nex50, 'attributes')).toEqual([
      'Escolher o atributo que aumenta no NEX 20%',
      'Escolher o atributo que aumenta no NEX 50%',
    ])
  })

  it('Origem: a escolha e a desconhecida; as 2 perícias do Amnésico ficam em Perícias', () => {
    expect(getCreatorStepPending(edit(completeDraft({}), d => { d.origin = 'pirata' }), 'origin')).toEqual(['Trocar a origem desconhecida (pirata)'])
    const amnesiac = completeDraft({ origin: 'amnesiac', nex: 5 })
    const gm = (choices: string[]) => edit(amnesiac, d => { d.originGmSkillChoices = choices })
    expect(getCreatorStepPending(gm([]), 'origin')).toEqual([])
    expect(getCreatorStepPending(gm([]), 'skills')).toEqual(['Escolher 2 perícias da origem Amnésico'])
    expect(getCreatorStepPending(gm(['stealth']), 'skills')).toEqual(['Escolher mais 1 perícia da origem Amnésico'])
    // Sem as perícias livres da classe (Artes é uma delas, e repetiria a da origem).
    expect(getCreatorStepPending(gm(['stealth', 'crime', 'piloting']), 'skills')).toEqual(['Desmarcar 1 perícia da origem Amnésico: ela dá 2'])
    // A marcada duas vezes e a desconhecida pedem a troca (M8 da sexta auditoria).
    expect(getCreatorStepPending(gm(['stealth', 'stealth']), 'skills')).toEqual([
      'Trocar Furtividade nas perícias da origem Amnésico: ela está marcada duas vezes',
    ])
    expect(getCreatorStepPending(gm(['stealth', 'alquimia']), 'skills')).toEqual([
      'Trocar a perícia desconhecida (alquimia) nas perícias da origem Amnésico',
    ])
  })

  it('Classe: a escolha; a desconhecida pede troca nas Perícias e na Trilha', () => {
    expect(getCreatorStepPending(edit(completeDraft({ nex: 35 }), d => { d.class = null }), 'class')).toEqual(['Escolher a classe'])
    const unknown = edit(completeDraft({ nex: 35 }), d => { (d as { class: string }).class = 'mago' })
    expect(getCreatorStepPending(unknown, 'class')).toEqual(['Trocar a classe desconhecida (mago)'])
    expect(getCreatorStepPending(unknown, 'skills')).toEqual([])
  })

  it('Perícias da classe: os grupos, as livres (com a conta) e o Perito', () => {
    const combatant = completeDraft({ class: 'combatant', nex: 5 })
    expect(getCreatorStepPending(edit(combatant, d => { d.classChoiceGroupPicks = [] }), 'skills')).toEqual([
      'Escolher Luta ou Pontaria da classe Combatente',
      'Escolher Fortitude ou Reflexos da classe Combatente',
    ])
    const free = (picks: string[]) => getCreatorStepPending(edit(combatant, d => { d.classFreeSkillChoices = picks }), 'skills')
    expect(free([])).toEqual(['Escolher 3 perícias livres da classe Combatente'])
    expect(free(['arts'])).toEqual(['Escolher mais 2 perícias livres da classe Combatente'])
    expect(free(['arts', 'crime', 'stealth', 'piloting'])).toEqual([
      'Desmarcar 1 perícia livre da classe Combatente: são 3 (1 da classe e 2 do Intelecto)',
    ])
    // A escolha gravada que repete outra fonte ou não vale pede a troca, com a conta certa (p. 22, M8).
    expect(getCreatorStepPending(edit(combatant, d => { d.origin = 'brawler' }), 'skills')).toEqual([
      'Trocar Luta na escolha Luta ou Pontaria da classe Combatente: já vem da origem Lutador',
    ])
    expect(getCreatorStepPending(edit(combatant, d => { d.classChoiceGroupPicks = ['crime', 'fortitude'] }), 'skills')).toEqual([
      'Trocar Crime na escolha Luta ou Pontaria da classe Combatente: ela não é uma das opções',
    ])
    expect(free(['science', 'arts', 'crime'])).toEqual([
      'Trocar Ciências nas perícias livres da classe Combatente: já vem da origem Acadêmico',
    ])
    expect(free(['fighting', 'arts', 'crime'])).toEqual([
      'Trocar Luta nas perícias livres da classe Combatente: já vem da escolha Luta ou Pontaria',
    ])
    expect(free(['arts', 'arts', 'crime'])).toEqual(['Trocar Artes nas perícias livres da classe Combatente: ela está marcada duas vezes'])
    expect(free(['alquimia', 'arts', 'crime'])).toEqual(['Trocar a perícia desconhecida (alquimia) nas perícias livres da classe Combatente'])
    expect(getCreatorStepPending(edit(completeDraft({ class: 'occultist', nex: 5 }), d => { d.classFreeSkillChoices[0] = 'occultism' }), 'skills')).toEqual([
      'Trocar Ocultismo nas perícias livres da classe Ocultista: ela já é fixa da classe',
    ])
    // O Amnésico com Luta e Pontaria: o grupo vira uma escolha livre (p. 22, M36).
    const open = completeDraft({ origin: 'amnesiac', originGmSkillChoices: ['fighting', 'aim'], class: 'combatant', nex: 5 })
    expect(getCreatorStepPending(open, 'skills')).toEqual([])
    expect(getCreatorStepPending(edit(open, d => { d.classChoiceGroupPicks[0] = null }), 'skills')).toEqual([
      'Escolher outra perícia no lugar de Luta ou Pontaria da classe Combatente: você já tem Luta e Pontaria',
    ])
    expect(getCreatorStepPending(edit(open, d => { d.classChoiceGroupPicks[0] = 'fighting' }), 'skills')).toEqual([
      'Trocar Luta na escolha Luta ou Pontaria da classe Combatente: já vem da origem Amnésico',
    ])
    // O Intelecto aumentado também dá perícia livre (p. 15): a conta usa o do NEX da ficha.
    const raised = completeDraft({ class: 'combatant', nex: 80 })
    expect(raised.attributeIncreaseChoices[2]).toBe('intellect')
    expect(getCreatorStepPending(edit(raised, d => { d.classFreeSkillChoices.push('piloting') }), 'skills')).toEqual([
      'Desmarcar 1 perícia livre da classe Combatente: são 4 (1 da classe e 3 do Intelecto)',
    ])
    expect(getCreatorStepPending(edit(raised, d => { d.classFreeSkillChoices.pop() }), 'skills')).toEqual([
      'Escolher mais 1 perícia livre da classe Combatente',
    ])
    // A perícia fixa da classe que a origem já dá vira uma livre a mais (pág. 25).
    const cultist = completeDraft({ class: 'occultist', origin: 'repentant-cultist', nex: 5 })
    expect(getCreatorStepPending(edit(cultist, d => { d.classFreeSkillChoices.push('piloting') }), 'skills')).toEqual([
      'Desmarcar 1 perícia livre da classe Ocultista: são 6 (3 da classe, 2 do Intelecto e 1 da perícia fixa que a origem já dá)',
    ])

    const specialist = completeDraft({ class: 'specialist', nex: 5 })
    const expert = (picks: string[]) => getCreatorStepPending(edit(specialist, d => { d.expertSkillChoices = picks }), 'skills')
    expect(expert([])).toEqual(['Escolher 2 perícias treinadas para o Perito'])
    expect(expert(['science'])).toEqual(['Escolher mais 1 perícia treinada para o Perito'])
    expect(expert(['science', 'fighting'])).toEqual(['Trocar Luta no Perito: Luta e Pontaria não valem nele'])
    expect(expert(['science', 'piloting'])).toEqual(['Trocar Pilotagem no Perito: ela não é uma perícia treinada'])
    expect(expert(['science', 'investigation', 'arts'])).toEqual(['Desmarcar 1 perícia do Perito: são 2'])
    // Com as duas válidas, a inválida a mais se desmarca; com vaga, se troca (p. 28, M11).
    expect(expert(['science', 'investigation', 'fighting'])).toEqual(['Desmarcar Luta do Perito: Luta e Pontaria não valem nele'])
    expect(expert(['science', 'investigation', 'piloting'])).toEqual(['Desmarcar Pilotagem do Perito: ela não é uma perícia treinada'])
    expect(expert(['science', 'science'])).toEqual(['Trocar Ciências no Perito: ela está marcada duas vezes'])
    expect(expert(['science', 'alquimia'])).toEqual(['Trocar a perícia desconhecida (alquimia) no Perito'])
    expect(expert(['fighting', 'piloting', 'aim'])).toEqual([
      'Trocar Luta no Perito: Luta e Pontaria não valem nele',
      'Trocar Pilotagem no Perito: ela não é uma perícia treinada',
      'Desmarcar Pontaria do Perito: Luta e Pontaria não valem nele',
    ])
  })

  it('Perícias também tem os Graus de Treinamento e o Treinamento em Perícia; o elemento fica na Trilha', () => {
    const combatant = completeDraft({ class: 'combatant', nex: 35 })
    expect(getCreatorStepPending(edit(combatant, d => { d.skillGradeChoices = [] }), 'skills')).toEqual([
      'Escolher 3 perícias do Grau de Treinamento do NEX 35%',
    ])
    expect(getCreatorStepPending(edit(combatant, d => { d.skillGradeChoices = [d.skillGradeChoices[0].slice(0, 1)] }), 'skills')).toEqual([
      'Escolher mais 2 perícias do Grau de Treinamento do NEX 35%',
    ])
    expect(getCreatorStepPending(edit(combatant, d => { d.skillGradeChoices[0].push('fortitude') }), 'skills')).toEqual([
      'Desmarcar 1 perícia do Grau de Treinamento do NEX 35%: são 3 (1 da classe e 2 do Intelecto)',
    ])
    // A perícia que o grau não sobe fica marcada, com a troca (p. 26, M9).
    expect(getCreatorStepPending(edit(combatant, d => { d.skillGradeChoices[0][2] = 'piloting' }), 'skills')).toEqual([
      'Trocar Pilotagem no Grau de Treinamento do NEX 35%: ela não é uma perícia treinada',
    ])
    expect(getCreatorStepPending(edit(combatant, d => { d.skillGradeChoices[0][2] = d.skillGradeChoices[0][0] }), 'skills')).toEqual([
      'Trocar Ciências no Grau de Treinamento do NEX 35%: ela está marcada duas vezes',
    ])
    // O Intelecto de agora, com o aumento do NEX 80% (decisão do dono de 2026-12-10), vale nos dois graus.
    const raised = completeDraft({ class: 'combatant', nex: 80 })
    expect(raised.skillGradeChoices.map(slot => slot.length)).toEqual([4, 4])
    expect(getCreatorStepPending(edit(raised, d => { d.skillGradeChoices[0].pop() }), 'skills')).toEqual([
      'Escolher mais 1 perícia do Grau de Treinamento do NEX 35%',
    ])

    const training = completeDraft({ class: 'specialist', nex: 15 }, { powers: ['skill-training'] })
    expect(getCreatorStepPending(edit(training, d => { d.powerParams['slot-0'] = [] }), 'skills')).toEqual([
      'Escolher 2 perícias do Treinamento em Perícia (NEX 15%)',
    ])
    expect(getCreatorStepPending(edit(training, d => { d.powerParams['slot-0'].push('piloting') }), 'skills')).toEqual([
      'Desmarcar 1 perícia do Treinamento em Perícia (NEX 15%): ele dá 2',
    ])
    // O Treinamento em Perícia conta pelo NEX do espaço (p. 26, M10 e M34), mesmo numa ficha de NEX maior.
    const at45 = completeDraft({ class: 'specialist', nex: 45 }, { powers: ['skill-training', undefined, 'skill-training'] })
    expect(getCreatorStepPending(edit(at45, d => { d.powerParams['slot-0'][1] = 'science' }), 'skills')).toEqual([
      'Trocar Ciências no Treinamento em Perícia (NEX 15%): ela já é treinada, e o poder só a sobe para veterana a partir do NEX 35%',
    ])
    expect(at45.skillGradeChoices[0]).toContain('science')
    expect(getCreatorStepPending(edit(at45, d => { d.powerParams['slot-2'][1] = 'science' }), 'skills')).toEqual([
      'Trocar Ciências no Treinamento em Perícia (NEX 45%): ela já é veterana, e o poder só a sobe para expert a partir do NEX 70%',
    ])
    const versatility = edit(completeDraft({ class: 'specialist', nex: 50 }), d => {
      d.versatilityChoice = { kind: 'power', powerId: 'skill-training' }
    })
    expect(getCreatorStepPending(versatility, 'skills')).toEqual(['Escolher 2 perícias do Treinamento em Perícia (Versatilidade)'])

    const element = completeDraft({ class: 'occultist', nex: 15 }, { powers: ['element-specialist'] })
    const noElement = edit(element, d => { d.powerParams['slot-0'] = [] })
    expect(getCreatorStepPending(noElement, 'progression')).toEqual(['Escolher o elemento do Especialista em Elemento (NEX 15%)'])
    expect(getCreatorStepPending(noElement, 'skills')).toEqual([])
  })

  it('Atributos: o aumento que passaria de 5 e o que não é atributo pedem a troca (p. 26, M12)', () => {
    const capped = completeDraft({
      class: 'combatant', nex: 95,
      attributes: { agility: 3, strength: 1, intellect: 2, presence: 1, vigor: 2 },
      attributeIncreaseChoices: ['agility', 'agility', 'intellect', 'vigor'],
    })
    expect(getCreatorStepPending(capped, 'attributes')).toEqual([])
    expect(getCreatorStepPending(edit(capped, d => { d.attributeIncreaseChoices[3] = 'agility' }), 'attributes')).toEqual([
      'Trocar o atributo que aumenta no NEX 95%: Agilidade já está em 5, o teto dos aumentos',
    ])
    const combatant = completeDraft({ class: 'combatant', nex: 35 })
    expect(getCreatorStepPending(edit(combatant, d => { d.attributeIncreaseChoices = ['sorte' as never] }), 'attributes')).toEqual([
      'Trocar o atributo desconhecido (sorte) que aumenta no NEX 20%',
    ])
  })

  it('Trilha e poderes: a Versatilidade com a própria trilha pede a troca (p. 26, M13)', () => {
    const specialist = completeDraft({ class: 'specialist', nex: 50 })
    const own = edit(specialist, d => { d.versatilityChoice = { kind: 'trilha', trilhaId: d.trilha! } })
    const name = getTrilha(specialist.trilha!)!.name
    expect(getCreatorStepPending(own, 'progression')).toEqual([
      `Trocar a trilha da Versatilidade: ${name} já é a sua trilha, e ela dá o 1º poder de uma trilha diferente`,
    ])
  })

  it('Rituais: o ritual do Ocultista acima do círculo do espaço ou fora do livro pede a troca (p. 32, M14 e M15)', () => {
    const occultist = completeDraft({ class: 'occultist', nex: 25 })
    // Um ritual de 2º círculo que a ficha ainda não tem (o espaço do NEX 25% já tem um).
    const second = RITUALS.find(r => r.circle === 2 && r.elements.length === 1 && !occultist.ritualChoices.includes(r.id))!
    expect(getCreatorStepPending(edit(occultist, d => { d.ritualChoices[0] = second.id }), 'rituals')).toEqual([
      `Trocar ${second.name} no Ritual 1 do Ocultista: os rituais iniciais são de 1º círculo`,
    ])
    expect(getCreatorStepPending(edit(occultist, d => { d.ritualChoices[5] = second.id }), 'rituals')).toEqual([
      `Trocar ${second.name} no Ritual 6 do Ocultista: no NEX 20%, o Ocultista conjura até o 1º círculo`,
    ])
    expect(getCreatorStepPending(edit(occultist, d => { d.ritualChoices[2] = 'alquimia' }), 'rituals')).toEqual([
      'Trocar o ritual desconhecido (alquimia) no Ritual 3 do Ocultista',
    ])
  })

  it('Trilha e poderes: a trilha, os poderes de classe e a Versatilidade', () => {
    const combatant = completeDraft({ class: 'combatant', nex: 35 })
    const progression = (change: (d: OrdemCharacterDraft) => void) => getCreatorStepPending(edit(combatant, change), 'progression')
    expect(progression(d => { d.trilha = null })).toEqual(['Escolher a trilha'])
    expect(progression(d => { d.trilha = 'infiltrator' })).toEqual(['Trocar a trilha Infiltrador: ela é do Especialista'])
    expect(progression(d => { d.trilha = 'samurai' })).toEqual(['Trocar a trilha desconhecida (samurai)'])
    expect(progression(d => { d.powerChoices = [] })).toEqual(['Escolher 2 poderes de classe (NEX 15% e NEX 30%)'])
    expect(progression(d => { d.powerChoices[1] = null })).toEqual(['Escolher mais 1 poder de classe (NEX 30%)'])
    expect(progression(d => { d.powerChoices[0] = 'two-weapon-fighting' })).toEqual([
      'Trocar o poder Combater com Duas Armas (NEX 15%): requer Agilidade 3 (você tem 2)',
    ])
    expect(progression(d => { d.powerChoices[0] = 'hacker' })).toEqual(['Trocar o poder Hacker (NEX 15%): ele não é um poder do Combatente'])

    const medic = completeDraft({ class: 'specialist', nex: 10, trilha: 'field-medic', origin: 'healthcare-worker' })
    expect(getCreatorStepPending(edit(medic, d => { d.origin = 'academic' }), 'progression')).toEqual([
      'Trocar a trilha Médico de Campo, que exige treino em Medicina, ou treinar Medicina em Perícias',
    ])

    const specialist = completeDraft({ class: 'specialist', nex: 50 })
    const versatility = (choice: OrdemCharacterDraft['versatilityChoice']) =>
      getCreatorStepPending(edit(specialist, d => { d.versatilityChoice = choice }), 'progression')
    expect(versatility(null)).toEqual(['Escolher a Versatilidade: um poder de classe ou o 1º poder de outra trilha'])
    expect(versatility({ kind: 'power', powerId: specialist.powerChoices[0]! })).toEqual([
      'Trocar o poder Artista Marcial da Versatilidade: já escolhido em outro poder (não é repetível)',
    ])
    expect(versatility({ kind: 'trilha', trilhaId: 'warrior' })).toEqual(['Trocar a trilha Guerreiro da Versatilidade: ela é do Combatente'])

    // O Mestre em Elemento vem do Especialista em qualquer elemento, e o elemento dele é o do Especialista (p. 34, M6).
    const master = completeDraft({ class: 'occultist', nex: 45 }, { powers: ['element-specialist', undefined, 'element-master'] })
    expect(getCreatorStepPending(master, 'progression')).toEqual([])
    expect(getCreatorStepPending(edit(master, d => { d.powerParams['slot-2'] = ['death'] }), 'progression')).toEqual([
      'Trocar o elemento do Mestre em Elemento (NEX 45%): o pré-requisito pede o do seu Especialista em Elemento, Sangue',
    ])
    // O Especialista sem elemento: só a pendência dele.
    expect(getCreatorStepPending(edit(master, d => { d.powerParams['slot-0'] = []; d.powerParams['slot-2'] = ['death'] }), 'progression')).toEqual([
      'Escolher o elemento do Especialista em Elemento (NEX 15%)',
    ])
    // O Especialista que chega no mesmo NEX não abre o Mestre.
    expect(getCreatorStepPending(edit(master, d => {
      d.powerChoices = [d.powerChoices[1], 'element-master', 'element-specialist']
      d.powerParams = { 'slot-1': ['blood'], 'slot-2': ['blood'] }
    }), 'progression')).toEqual(['Trocar o poder Mestre em Elemento (NEX 30%): requer Especialista em Elemento no mesmo elemento; requer NEX 45% (esta escolha é feita em NEX 30%)'])
  })

  it('Poderes paranormais: a afinidade, o poder de cada fonte e a Expansão de Conhecimento', () => {
    expect(getCreatorStepPending(edit(completeDraft({ nex: 50 }), d => { d.affinityElement = null }), 'paranormal')).toEqual([
      'Escolher o elemento de afinidade',
    ])
    const transcend = completeDraft({ class: 'combatant', nex: 15 }, { powers: ['transcend'] })
    const paranormal = (choice: OrdemCharacterDraft['paranormalPowerChoices']['slot-0']) =>
      getCreatorStepPending(edit(transcend, d => { d.paranormalPowerChoices = choice ? { 'slot-0': choice } : {} }), 'paranormal')
    expect(paranormal(undefined)).toEqual(['Escolher o poder paranormal do Transcender do NEX 15%'])
    expect(paranormal({ powerId: 'telecinese' })).toEqual(['Trocar o poder paranormal desconhecido do Transcender do NEX 15%'])
    expect(paranormal({ powerId: 'resist-element' })).toEqual(['Escolher o elemento de Resistir a Elemento do Transcender do NEX 15%'])
    expect(paranormal({ powerId: 'precognition' })).toEqual([
      'Trocar Precognição do Transcender do NEX 15%: requer Conhecimento 1 (você tem 0 poder(es) de Conhecimento antes deste)',
    ])
    // A origem que dá o poder (Cultista Arrependido) e a Versatilidade também são fontes.
    const cultist = edit(completeDraft({ origin: 'repentant-cultist', nex: 5 }), d => { d.paranormalPowerChoices = {} })
    expect(getCreatorStepPending(cultist, 'paranormal')).toEqual(['Escolher o poder paranormal dos Traços do Outro Lado (origem)'])
    const viaVersatility = edit(completeDraft({ class: 'occultist', nex: 50 }, { versatility: { kind: 'power', powerId: 'transcend' } }), d => {
      d.paranormalPowerChoices = {}
    })
    expect(getCreatorStepPending(viaVersatility, 'paranormal')).toEqual([
      'Escolher o poder paranormal do Transcender da Versatilidade (NEX 50%)',
    ])

    const expansion = (target?: { classPowerId: string; classPowerParams?: string[] }) => {
      const d = expansionDraft()
      d.paranormalPowerChoices['slot-1'] = { powerId: 'knowledge-expansion', ...target }
      return getCreatorStepPending(d, 'paranormal')
    }
    const from = 'do Transcender do NEX 30%'
    expect(expansion()).toEqual([`Escolher o poder de classe da Expansão de Conhecimento ${from}`])
    expect(expansion({ classPowerId: 'voar' })).toEqual([`Trocar o poder de classe desconhecido da Expansão de Conhecimento ${from}`])
    expect(expansion({ classPowerId: 'tireless' })).toEqual([
      `Trocar Incansável na Expansão de Conhecimento ${from}: ela só ensina poder de outra classe`,
    ])
    expect(expansion({ classPowerId: 'quick-hands' })).toEqual([
      `Trocar Mãos Rápidas na Expansão de Conhecimento ${from}: requer Agilidade 3 (você tem 2)`,
      `Trocar Mãos Rápidas na Expansão de Conhecimento ${from}: requer treino em Crime`,
    ])
    expect(expansion({ classPowerId: 'element-specialist' })).toEqual([
      `Escolher o elemento do Especialista em Elemento na Expansão de Conhecimento ${from}`,
    ])
  })

  it('Rituais: o do Aprender Ritual, que se escolhe e se troca aqui, os espaços bônus e os do Ocultista', () => {
    const learn = completeDraft({ class: 'combatant', nex: 15 }, { powers: ['transcend'], paranormal: { 'slot-0': { powerId: 'learn-ritual' } } })
    const ritual = (change: (c: NonNullable<OrdemCharacterDraft['paranormalPowerChoices']['slot-0']>) => void) =>
      edit(learn, d => change(d.paranormalPowerChoices['slot-0']!))
    const from = 'do Aprender Ritual do Transcender do NEX 15%'
    expect(getCreatorStepPending(ritual(c => { delete c.ritualId }), 'rituals')).toEqual([`Escolher o ritual ${from} (até o 1º círculo)`])
    expect(getCreatorStepPending(ritual(c => { c.ritualId = 'amaldicoar-arma' }), 'rituals')).toEqual([
      'Escolher o elemento de Amaldiçoar Arma no Aprender Ritual do Transcender do NEX 15%',
    ])
    const tooHigh = ritual(c => { c.ritualId = ritualOfCircle(2) })
    expect(getCreatorStepPending(tooHigh, 'rituals')).toEqual([
      `Trocar o ritual ${from}: ritual de 2º círculo — nesta escolha (NEX 15%) o máximo é o 1º`,
    ])
    expect(getCreatorStepPending(tooHigh, 'paranormal')).toEqual([])
    // A mesma frase sai da área Rituais e da área Poderes paranormais, e vira uma.
    expect(getCreatorStepPending(ritual(c => { c.ritualId = 'invocar-dragao' }), 'rituals')).toEqual([`Trocar o ritual ${from}: ritual desconhecido`])

    const scholar = completeDraft({ class: 'occultist', nex: 55, trilha: 'scholar' })
    expect(getCreatorStepPending(edit(scholar, d => { d.bonusRitualChoices = {} }), 'rituals')).toEqual([
      'Escolher o ritual de 1º círculo do Saber Ampliado',
      'Escolher o ritual de 2º círculo do Saber Ampliado',
      'Escolher o ritual de 3º círculo do Saber Ampliado',
      'Escolher 2 rituais de 1º ou 2º círculo do Grimório Ritualístico',
      'Escolher o ritual de 3º círculo do Grimório Ritualístico',
    ])
    expect(getCreatorStepPending(edit(scholar, d => { d.bonusRitualChoices['scholar-10-base-0'] = 'alterar-memoria' }), 'rituals')).toEqual([
      'Trocar Alterar Memória no Saber Ampliado: ali só entra ritual de 1º círculo',
    ])
    expect(getCreatorStepPending(edit(scholar, d => { d.bonusRitualChoices['scholar-10-base-0'] = 'alquimia' }), 'rituals')).toEqual([
      'Trocar o ritual desconhecido (alquimia) no Saber Ampliado',
    ])

    const occultist = completeDraft({ class: 'occultist', nex: 55 })
    const rituals = (change: (d: OrdemCharacterDraft) => void) => getCreatorStepPending(edit(occultist, change), 'rituals')
    expect(rituals(d => { d.ritualChoices = [] })).toEqual(['Escolher 13 rituais'])
    expect(rituals(d => { d.ritualChoices = d.ritualChoices.slice(0, 2) })).toEqual(['Escolher mais 11 rituais'])
    expect(rituals(d => { d.ritualChoices[0] = 'amaldicoar-arma' })).toEqual(['Escolher o elemento de Amaldiçoar Arma'])
    expect(rituals(d => {
      d.ritualChoices[0] = 'amaldicoar-arma'
      d.ritualChoices[1] = 'amaldicoar-arma'
      d.ritualElementChoices = { 0: 'blood', 1: 'blood' }
    })).toEqual(['Trocar um dos rituais Amaldiçoar Arma de Sangue: o mesmo ritual só vale uma vez por elemento'])
  })

  // M16 da sexta auditoria: cada ritual se conhece uma vez, e o de mais de um elemento uma vez por
  // elemento (F32). Na ordem da etapa, quem repete quem veio antes é que troca.
  it('Rituais: o ritual repetido no espaço bônus e no segundo Aprender Ritual pede a troca (M16)', () => {
    const scholar = completeDraft({ class: 'occultist', nex: 55, trilha: 'scholar' })
    const [first] = scholar.ritualChoices
    expect(getCreatorStepPending(edit(scholar, d => { d.bonusRitualChoices['scholar-10-base-0'] = first! }), 'rituals')).toEqual([
      `Trocar ${RITUALS.find(r => r.id === first)!.name} no Saber Ampliado: já conhecido pelo Ritual 1 do Ocultista`,
    ])
    const grimoire = edit(scholar, d => { d.bonusRitualChoices['scholar-40-base-0'] = d.bonusRitualChoices['scholar-10-base-0'] })
    expect(getCreatorStepPending(grimoire, 'rituals')).toEqual([
      `Trocar ${RITUALS.find(r => r.id === scholar.bonusRitualChoices['scholar-10-base-0'])!.name} no Grimório Ritualístico: já conhecido pelo Saber Ampliado (Trilha Graduado)`,
    ])
    const curse = edit(scholar, d => {
      d.ritualChoices[0] = 'amaldicoar-arma'
      d.bonusRitualChoices['scholar-10-base-0'] = 'amaldicoar-arma'
      d.ritualElementChoices = { ...d.ritualElementChoices, 0: 'death', 'bonus:scholar-10-base-0': 'death' }
    })
    expect(getCreatorStepPending(curse, 'rituals')).toEqual([
      'Trocar Amaldiçoar Arma de Morte no Saber Ampliado: já conhecido pelo Ritual 1 do Ocultista',
    ])

    // O segundo Aprender Ritual confere contra o primeiro mesmo quando o primeiro não vale.
    const twoLearn = completeDraft({ class: 'combatant', nex: 45 }, {
      powers: ['transcend', undefined, 'transcend'],
      paranormal: { 'slot-0': { powerId: 'learn-ritual' }, 'slot-2': { powerId: 'learn-ritual' } },
    })
    const repeated = edit(twoLearn, d => {
      d.paranormalPowerChoices['slot-0']!.ritualId = ritualOfCircle(2)
      d.paranormalPowerChoices['slot-2']!.ritualId = ritualOfCircle(2)
    })
    expect(getCreatorStepPending(repeated, 'rituals')).toEqual([
      'Trocar o ritual do Aprender Ritual do Transcender do NEX 15%: ritual de 2º círculo — nesta escolha (NEX 15%) o máximo é o 1º',
      'Trocar o ritual do Aprender Ritual do Transcender do NEX 45%: ritual já conhecido por outra fonte',
    ])
  })

  // M18 da sexta auditoria: "Quando aprender este ritual, escolha um elemento entre Conhecimento,
  // Energia, Morte e Sangue" (Amaldiçoar Arma, p. 124).
  it('Rituais: o elemento do Amaldiçoar Arma vem da lista dele, também o da trilha (M18)', () => {
    const blade = completeDraft({ class: 'occultist', nex: 10, trilha: 'paranormal-blade' })
    expect(getCreatorStepPending(edit(blade, d => { delete d.ritualElementChoices['granted:amaldicoar-arma'] }), 'rituals')).toEqual([
      'Escolher o elemento de Amaldiçoar Arma (Lâmina Maldita)',
    ])
    expect(getCreatorStepPending(edit(blade, d => { d.ritualElementChoices['granted:amaldicoar-arma'] = 'fear' }), 'rituals')).toEqual([
      'Trocar o elemento de Amaldiçoar Arma (Lâmina Maldita): o ritual não tem o elemento Medo',
    ])
    expect(getCreatorStepPending(edit(blade, d => {
      d.ritualChoices[0] = 'amaldicoar-arma'
      d.ritualElementChoices = { ...d.ritualElementChoices, 0: 'fear' }
    }), 'rituals')).toEqual(['Trocar o elemento de Amaldiçoar Arma no Ritual 1 do Ocultista: o ritual não tem o elemento Medo'])
    const scholar = completeDraft({ class: 'occultist', nex: 10, trilha: 'scholar' })
    expect(getCreatorStepPending(edit(scholar, d => {
      d.bonusRitualChoices['scholar-10-base-0'] = 'amaldicoar-arma'
      d.ritualElementChoices['bonus:scholar-10-base-0'] = 'fear'
    }), 'rituals')).toEqual(['Trocar o elemento de Amaldiçoar Arma no Saber Ampliado: o ritual não tem o elemento Medo'])
  })

  // M17 da sexta auditoria: "Escolha um ritual que você conhece" (Ritual Predileto, p. 34).
  it('Rituais: o Ritual Predileto que a ficha não conhece pede a troca (M17)', () => {
    const favored = completeDraft({ class: 'occultist', nex: 15 }, { powers: ['favored-ritual'] })
    const fourth = RITUALS.find(r => r.circle === 4)!
    expect(getCreatorStepPending(edit(favored, d => { d.favoriteRitual = d.ritualChoices[0] }), 'rituals')).toEqual([])
    expect(getCreatorStepPending(edit(favored, d => { d.favoriteRitual = fourth.id }), 'rituals')).toEqual([
      `Trocar ${fourth.name} no Ritual Predileto: você não conhece esse ritual`,
    ])
    expect(getCreatorStepPending(edit(favored, d => { d.favoriteRitual = 'alquimia' }), 'rituals')).toEqual([
      'Trocar o ritual desconhecido (alquimia) no Ritual Predileto',
    ])
  })

  it('Equipamento e patente: a carga, as vagas, as maldições e as escolhas dos itens', () => {
    const combatant = completeDraft({ class: 'combatant', nex: 5 })
    const equipment = (change: (d: OrdemCharacterDraft) => void) => getCreatorStepPending(edit(combatant, change), 'equipment')
    expect(equipment(d => {
      d.attributes = { agility: 3, strength: 0, intellect: 2, presence: 2, vigor: 2 }
      d.equipmentChoices = ['protecao-leve', 'faca', 'faca#2', 'faca#3']
    })).toEqual(['Tirar itens: a carga (5 espaços) passa do dobro do seu limite (4)'])
    expect(equipment(d => { d.equipmentChoices = ['revolver', 'pistola', 'protecao-leve'] })).toEqual([
      'Tirar 1 item de categoria I ou maior, ou subir a patente: Recruta tem 2 vagas de categoria I ou maior',
    ])
    expect(equipment(d => { d.equipmentChoices = ['fuzil-assalto'] })).toEqual([
      'Tirar 1 item de categoria II ou maior, ou subir a patente: Recruta não tem vaga de categoria II ou maior',
    ])
    // M3: II do item e III de modificações, sem redução que o traga de volta a IV.
    expect(equipment(d => {
      d.patente = 'agente-elite'
      d.equipmentChoices = ['protecao-pesada']
      d.equipmentModifications = { 'protecao-pesada': ['antibombas', 'blindada', 'reforcada'] }
    })).toEqual([
      'Tirar modificações ou maldições de Proteção Pesada: o item fica acima da categoria IV, e o livro só deixa escolher até a IV (p. 53)',
    ])

    const geared = completeDrafts().find(d => d.patente === 'oficial-operacoes')!
    const gear = (change: (d: OrdemCharacterDraft) => void) => getCreatorStepPending(edit(geared, change), 'equipment')
    expect(gear(d => { d.patente = 'agente-elite' })).toEqual([])
    expect(gear(d => { d.patente = 'operador' })).toContain(
      'Tirar as maldições de Faca #1 e Faca #2 ou subir a patente: item amaldiçoado só vai a Agente Especial ou acima (p. 144)',
    )
    expect(gear(d => { d.equipmentCurses.faca = ['regenerativa'] })).toEqual(['Trocar a maldição Regenerativa de Faca #1: ela não vale para esse item'])
    expect(gear(d => { d.equipmentCurses.faca = ['lancinante', 'lancinante'] })).toEqual([
      'Tirar uma das maldições Lancinante de Faca #1: a mesma maldição não se repete no item',
    ])
    expect(gear(d => { d.equipmentCurses.faca = ['ritualistica', 'lancinante'] })).toEqual([
      'Trocar a maldição Lancinante ou Ritualística de Faca #1: Conhecimento e Sangue são elementos opostos (p. 144)',
    ])
    expect(gear(d => { d.equipmentCurseChoices = {} })).toEqual(['Escolher o elemento da maldição Antielemento em Faca #2'])
    // M19: a modificação que não vale fica aplicada, e a etapa pede a troca (p. 62; Tabelas 3.5, 3.7 e 3.9).
    expect(gear(d => { d.equipmentModifications.faca = ['mira-laser'] })).toEqual([
      'Tirar a modificação Mira Laser de Faca #1: ela não vale para esse item',
    ])
    expect(gear(d => { d.equipmentModifications.faca = ['turbinada'] })).toEqual(['Remover a modificação desconhecida (turbinada) de Faca #1'])
    // M22: o Kit de Perícia não dá bônus em perícia (p. 64).
    expect(gear(d => { d.equipmentModifications['kit-pericia'] = ['funcao-adicional'] })).toEqual([
      'Tirar a modificação Função Adicional de Kit de Perícia: ela não vale para esse item',
    ])
    // M21: a perícia do acessório (exceto Luta e Pontaria), o kit e o ritual guardado na arma Ritualística (p. 63 e 145).
    expect(gear(d => {
      d.accessorySkillChoices = { utensilio: ['fighting'], vestimenta: ['diplomacy', 'alquimia'] }
    })).toEqual([
      'Trocar Luta na perícia de Utensílio: um acessório não beneficia Luta nem Pontaria (p. 63)',
      'Trocar a perícia desconhecida (alquimia) da Função Adicional de Vestimenta',
    ])
    expect(gear(d => { d.kitSkillChoices = { 'kit-pericia': 'fighting', utensilio: 'alquimia' } })).toEqual([
      'Trocar a perícia desconhecida (alquimia) no kit da modificação Instrumental de Utensílio',
      'Trocar Luta na perícia do Kit de Perícia: essa perícia não pede kit (p. 63)',
    ])
    const ritual = RITUALS.find(r => r.circle === 1)!
    expect(gear(d => {
      d.equipmentCurses.faca = ['ritualistica']
      d.equipmentCurseChoices['faca:ritualistica'] = ritual.id
    })).toEqual([`Trocar ${ritual.name} no ritual armazenado de Faca #1: você não conhece esse ritual`])
    expect(gear(d => {
      d.equipmentCurses.faca = ['ritualistica']
      d.equipmentCurseChoices['faca:ritualistica'] = 'alquimia'
    })).toEqual(['Trocar o ritual desconhecido (alquimia) no ritual armazenado de Faca #1'])
    expect(gear(d => {
      d.equipmentChoices.push('protecao-leve')
      d.equipmentModifications['protecao-leve'] = ['reforcada', 'discreta-protecao']
    })).toEqual(['Tirar a modificação Discreta ou Reforçada de Proteção Leve: as duas não combinam no mesmo item (p. 62)'])
    expect(gear(d => { d.equipmentCurses.vestimenta = ['conjuracao'] })).toEqual([
      'Escolher o ritual de 1º círculo da maldição Conjuração em Vestimenta',
    ])
    expect(gear(d => {
      d.accessorySkillChoices = {}
      d.kitSkillChoices = {}
      d.equipmentElementChoices = {}
    })).toEqual([
      'Escolher a perícia de Utensílio',
      'Escolher a perícia de Vestimenta',
      'Escolher a perícia da Função Adicional de Vestimenta',
      'Escolher o kit da modificação Instrumental de Utensílio',
      'Escolher a perícia do Kit de Perícia',
      'Escolher o elemento do item Amarras',
    ])
  })
})

describe('as etapas que aparecem', () => {
  it('Trilha e poderes desde o NEX 10%; Poderes paranormais com fonte ou no NEX 50%; Rituais com algo a escolher', () => {
    const at5 = completeDraft({ class: 'combatant', nex: 5 })
    expect(getCreatorSteps(at5)).toEqual(['name', 'attributes', 'origin', 'class', 'skills', 'equipment', 'review'])
    expect(hasProgressionChoices(completeDraft({ class: 'combatant', nex: 10 }))).toBe(true)
    expect(hasParanormalChoices(completeDraft({ class: 'combatant', nex: 45 }))).toBe(false)
    expect(hasParanormalChoices(completeDraft({ class: 'combatant', nex: 50 }))).toBe(true)
    expect(hasParanormalChoices(completeDraft({ class: 'combatant', nex: 15 }, { powers: ['transcend'] }))).toBe(true)
    expect(hasParanormalChoices(completeDraft({ origin: 'repentant-cultist', nex: 5 }))).toBe(true)
    expect(hasRitualChoices(completeDraft({ class: 'occultist', nex: 5 }))).toBe(true)
    expect(hasRitualChoices(completeDraft({ class: 'specialist', nex: 99 }))).toBe(false)
    expect(hasRitualChoices(completeDraft({ class: 'combatant', nex: 15 }, {
      powers: ['transcend'], paranormal: { 'slot-0': { powerId: 'learn-ritual' } },
    }))).toBe(true)
    expect(getCreatorSteps(completeDraft({ class: 'occultist', nex: 99 }))).toEqual(CREATOR_STEPS)
  })

  it('a ficha que chega de fora abre na primeira etapa com pendência, ou na Revisão', () => {
    // Em branco, falta o começo: as Perícias e a Trilha mandam escolher a classe na etapa Classe, os
    // Poderes paranormais e os Rituais não têm o que escolher, e o Equipamento é opcional.
    expect(getCreatorMissingSteps(ordemDraft())).toEqual(['name', 'attributes', 'origin', 'class'])
    expect(getResumeStep(ordemDraft())).toBe('name')
    expect(getResumeStep(completeDraft({ class: 'occultist', nex: 55 }))).toBe('review')
    expect(getResumeStep(edit(completeDraft({ class: 'occultist', nex: 55 }), d => { d.ritualChoices = [] }))).toBe('rituals')
    expect(getCreatorMissingSteps(edit(completeDraft({ origin: 'amnesiac', nex: 50 }), d => {
      d.originGmSkillChoices = []
      d.affinityElement = null
    }))).toEqual(['skills', 'paranormal'])
  })

  it('a etapa feita: sem pendência e com o que ela precisa já escolhido', () => {
    const blank = ordemDraft()
    expect(isCreatorStepComplete(blank, 'equipment')).toBe(true)
    expect(isCreatorStepDone(blank, 'equipment')).toBe(false)
    expect(isCreatorStepDone(blank, 'skills')).toBe(false)
    expect(isCreatorStepDone(blank, 'progression')).toBe(false)
    const done = completeDraft({ class: 'combatant', nex: 35 })
    for (const step of CREATOR_STEPS) expect(isCreatorStepDone(done, step), step).toBe(true)
  })
})
