import { describe, it, expect } from 'vitest'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getEffectivePeLimit } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getOrdemClass } from '@rpg/rules/systems/ordem/utils/classUtils'
import { CREATOR_STEP_LABELS, getCreatorPending, getCreatorSteps } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { getCursedDerivedStats } from '@rpg/rules/systems/ordem/utils/curseUtils'
import { getModifiedDefenseBonus } from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { getDefenseReactions } from '@rpg/rules/systems/ordem/utils/sheetEffects'
import { completeDraft, completeDrafts, corpus, ordemDraft } from '@rpg/rules/test/ordemFixtures'
import { getReviewStepView, type ReviewSectionView } from '../useReviewStepView'

const section = (sections: ReviewSectionView[], step: string) => {
  const found = sections.find(item => item.step === step)
  if (!found) throw new Error(`sem a seção ${step}`)
  return found
}
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)
const values = (draft: OrdemCharacterDraft) => getReviewStepView(draft, false).numbers.stats.map(stat => stat.value)

/** Um Combatente no NEX 5% com a carga passada: a proteção sem proficiência (o escudo) e quatro facas. */
const OVERLOADED = () => completeDraft({ name: 'Agente Rui', class: 'combatant', nex: 5, equipmentChoices: ['escudo', 'faca', 'faca#2', 'faca#3', 'faca#4'] })

describe('a vista da Revisão do Ordem', () => {
  it('em todo o leque, a Revisão diz o que o motor cobra, etapa a etapa, e nenhuma seção fica vazia', () => {
    for (const draft of corpus()) {
      const pending = getCreatorPending(draft)
      const view = getReviewStepView(draft, true)
      expect(view.pending).toEqual(pending.map(item => ({ step: item.step, stepName: CREATOR_STEP_LABELS[item.step], text: lowerFirst(item.text) })))
      expect(view.sections.map(item => item.step)).toEqual(getCreatorSteps(draft, pending).filter(step => step !== 'review'))
      for (const item of view.sections) {
        const texts = pending.filter(p => p.step === item.step).map(p => lowerFirst(p.text))
        expect(item.missing).toBe(texts.length > 0 ? `Falta: ${texts.join('; ')}.` : null)
        expect(item.summary.length > 0 || item.missing !== null).toBe(true)
      }
      expect(view.help?.length).toBeGreaterThan(0)
    }
  })

  it('nas fichas completas, nada falta, os números são os do motor e toda seção tem o escolhido', () => {
    for (const draft of completeDrafts()) {
      const view = getReviewStepView(draft, false)
      const stats = getCursedDerivedStats(draft, getOrdemClass(draft.class!)!, getModifiedDefenseBonus(draft))
      expect(view.pending).toEqual([])
      expect(view.numbers.stats).toEqual([
        { label: 'PV', value: String(stats.hp) },
        { label: 'PE', value: String(stats.pe) },
        { label: 'Sanidade', value: String(stats.sanity) },
        { label: 'Defesa', value: String(stats.defense) },
      ])
      expect(view.numbers.incomplete).toBe(false)
      expect(view.sections.every(item => item.missing === null)).toBe(true)
      expect(view.sections.flatMap(item => item.summary)).not.toContain('Nada escolhido ainda.')
    }
  })

  it('a ficha completa de um Combatente: a linha da galeria, os números e o resumo de cada etapa', () => {
    const view = getReviewStepView(completeDraft({ name: 'Agente Lia', class: 'combatant', nex: 5 }), false)
    // Os valores iniciais da classe valem no NEX 0%, e o NEX 5% já é um degrau (decisão de 2026-07-12, no motor):
    // PV 20 + Vigor 2 + (4 + Vigor 2); PE 2 + Presença 2 + (2 + Presença 2); Sanidade 12 + 3; Defesa 10 + Agilidade 2.
    expect(view.numbers).toEqual({
      name: 'Agente Lia',
      unnamed: false,
      line: 'Acadêmico · Combatente · NEX 5%',
      stats: [
        { label: 'PV', value: '28' },
        { label: 'PE', value: '8' },
        { label: 'Sanidade', value: '15' },
        { label: 'Defesa', value: '12' },
      ],
      incomplete: false,
    })
    // No NEX 5%, sem trilha, poder paranormal nem ritual: as etapas condicionais não aparecem.
    expect(view.sections.map(item => item.step)).toEqual(['name', 'attributes', 'origin', 'class', 'skills', 'equipment'])
    expect(section(view.sections, 'name').summary).toEqual(['Agente Lia · NEX 5%'])
    expect(section(view.sections, 'attributes').summary).toEqual(['AGI 2 · FOR 1 · INT 2 · PRE 2 · VIG 2'])
    expect(section(view.sections, 'origin').summary).toEqual(['Acadêmico', 'Perícias: Ciências e Investigação', 'Poder: Saber é Poder'])
    expect(section(view.sections, 'class').summary).toEqual(['Combatente', 'Habilidade: Ataque Especial'])
    expect(section(view.sections, 'skills').summary[0]).toMatch(/^Treinadas: /)
    // Sem item, a carga não aparece: ela só repetiria a capacidade.
    expect(section(view.sections, 'equipment')).toMatchObject({ summary: ['Patente: Recruta'], more: [], notes: [], missing: null })
  })

  it('a ficha em branco: as quatro pendências do motor, os números em "—" e cada seção com o que falta', () => {
    const view = getReviewStepView(ordemDraft(), false)
    expect(view.pending).toEqual([
      { step: 'name', stepName: 'Nome e NEX', text: 'dar um nome ao personagem' },
      { step: 'attributes', stepName: 'Atributos', text: 'distribuir os 4 pontos de atributo' },
      { step: 'origin', stepName: 'Origem', text: 'escolher a origem' },
      { step: 'class', stepName: 'Classe', text: 'escolher a classe' },
    ])
    expect(view.numbers).toEqual({
      name: 'Sem nome ainda',
      unnamed: true,
      line: 'NEX 5%',
      stats: [
        { label: 'PV', value: null },
        { label: 'PE', value: null },
        { label: 'Sanidade', value: null },
        { label: 'Defesa', value: null },
      ],
      incomplete: true,
    })
    expect(section(view.sections, 'name')).toMatchObject({ summary: ['NEX 5%'], missing: 'Falta: dar um nome ao personagem.' })
    // Os cinco atributos em 1 são o ponto de partida, não uma escolha.
    expect(section(view.sections, 'attributes')).toMatchObject({ summary: [], missing: 'Falta: distribuir os 4 pontos de atributo.' })
    expect(section(view.sections, 'class')).toMatchObject({ summary: [], missing: 'Falta: escolher a classe.' })
    expect(section(view.sections, 'skills')).toMatchObject({ summary: ['Nada escolhido ainda.'], missing: null })
    expect(section(view.sections, 'equipment')).toMatchObject({ summary: ['Patente: Recruta'], missing: null })
  })

  it('cada número espera só as etapas que entram na conta dele', () => {
    // A carga acima do dobro trava o Equipamento: a Sanidade já sai, o PV, o PE e a Defesa esperam.
    const heavy = completeDraft({ class: 'combatant', nex: 5, equipmentChoices: ['protecao-pesada', 'protecao-pesada#2', 'protecao-pesada#3'] })
    expect(new Set(getCreatorPending(heavy).map(p => p.step))).toEqual(new Set(['equipment']))
    expect(values(heavy)).toEqual([null, null, '15', null])
    // Sem a trilha, falta a Progressão, onde mora o Transcender: a Sanidade também espera.
    const noTrilha = { ...completeDraft({ class: 'combatant', nex: 35 }), trilha: null }
    expect(getCreatorPending(noTrilha).map(p => p.step)).toContain('progression')
    expect(values(noTrilha)).toEqual([null, null, null, null])
  })

  it('a seção longa vem fechada, com a linha curta; os avisos que não travam ficam no Equipamento', () => {
    const view = getReviewStepView(OVERLOADED(), false)
    expect(view.pending).toEqual([])
    // O escudo dá +2 e a sobrecarga tira 5: Defesa 10 + 2 + 2 − 5.
    expect(view.numbers.stats.find(stat => stat.label === 'Defesa')?.value).toBe('9')
    expect(section(view.sections, 'equipment')).toEqual({
      step: 'equipment',
      title: 'Equipamento e patente',
      summary: ['Recruta · 5 itens · 6 de 5 espaços'],
      more: ['Patente: Recruta', 'Carga: 6 de 5 espaços', 'Escudo', 'Faca #1', 'Faca #2', 'Faca #3', 'Faca #4'],
      moreLabel: 'Ver o equipamento',
      missing: null,
      notes: [
        'Sobrecarregado: 6 de 5 espaços. Já descontado na ficha: −5 na Defesa, −5 nas perícias com penalidade de carga e −3 m no deslocamento (p. 53). O teto é 10 espaços.',
        'Sem proficiência em Escudo: usando essa proteção, −2d20 nos testes de Força e Agilidade (p. 62).',
      ],
    })
  })

  it('o Ocultista vê os rituais com o custo, e o que falta de componente vira aviso', () => {
    const view = getReviewStepView(completeDraft({ class: 'occultist', nex: 5 }), false)
    // Três linhas curtas cabem no resumo: a seção não vira linha curta com "ver mais".
    const rituals = section(view.sections, 'rituals')
    expect(rituals.more).toEqual([])
    expect(rituals.summary).toHaveLength(3)
    expect(rituals.summary.every(line => /^.+ · 1º círculo · \d+ PE$/.test(line))).toBe(true)
    expect(section(view.sections, 'equipment').notes.some(note => note.startsWith('Faltam componentes ritualísticos de '))).toBe(true)
  })

  it('a afinidade diz quando ainda não vale: ela vem no primeiro Transcender a partir do NEX 50%', () => {
    const waiting = getReviewStepView(completeDraft({ class: 'specialist', nex: 50 }), false)
    expect(section(waiting.sections, 'paranormal').summary).toEqual(['Afinidade: Sangue, que vem no primeiro Transcender a partir do NEX 50% (p. 114)'])
    const active = getReviewStepView(completeDraft({ class: 'occultist', nex: 60 }, { versatility: { kind: 'power', powerId: 'transcend' } }), false)
    const lines = [...section(active.sections, 'paranormal').summary, ...section(active.sections, 'paranormal').more]
    expect(lines).toContain('Afinidade: Sangue')
  })

  describe('a Ajuda', () => {
    it('desligada, não há conta; ligada, o limite de PE e as reações de defesa que o motor dá', () => {
      const draft = completeDraft({ name: 'Agente Lia', class: 'combatant', nex: 5 })
      expect(getReviewStepView(draft, false).help).toBeNull()
      const help = getReviewStepView(draft, true).help!
      expect(help[0]).toBe(`Limite de PE por turno: ${getEffectivePeLimit(draft)}.`)
      const { dodge, block } = getDefenseReactions(draft, 12)
      const reactions = help.find(line => line.startsWith('Reações de defesa (p. 88), uma por rodada, declarada antes da rolagem do atacante: '))
      expect(Boolean(reactions)).toBe(Boolean(dodge || block))
      if (dodge) expect(reactions).toContain(`esquivando, Defesa ${dodge.total} (Reflexos`)
      if (block) expect(reactions).toContain(`bloqueando, RD ${block.total} contra um ataque corpo a corpo (Fortitude`)
    })

    it('a Sanidade perdida: a metade inicial do Cultista Arrependido e o ganho de cada Transcender', () => {
      // Ocultista no NEX 5%: Sanidade 20 + 5, e o Cultista Arrependido perde a metade da inicial (20 − 10).
      const cultist = getReviewStepView(completeDraft({ origin: 'repentant-cultist', class: 'occultist', nex: 5 }), true)
      expect(cultist.numbers.stats.find(stat => stat.label === 'Sanidade')?.value).toBe('15')
      expect(cultist.help).toContain('A Sanidade já vem com −10: Traços do Outro Lado, −10 (metade da Sanidade inicial da classe).')
      // Combatente: 3 de Sanidade por NEX, que o Transcender do NEX 15% não dá.
      const transcend = getReviewStepView(
        completeDraft({ class: 'combatant', nex: 15 }, { powers: ['transcend'], paranormal: { 'slot-0': { powerId: 'resist-element', element: 'death' } } }),
        true,
      )
      expect(transcend.help).toContain('A Sanidade já vem com −3: Transcender ×1, −3 (sem o ganho de Sanidade desse NEX).')
    })

    it('sem os números, a Ajuda diz o que vai mostrar', () => {
      expect(getReviewStepView(ordemDraft(), true).help).toEqual([
        'Com a classe escolhida, a Ajuda mostra aqui o limite de PE por turno, o que a Sanidade perde e as reações de defesa.',
      ])
      const heavy = completeDraft({ class: 'combatant', nex: 5, equipmentChoices: ['protecao-pesada', 'protecao-pesada#2', 'protecao-pesada#3'] })
      expect(getReviewStepView(heavy, true).help).toEqual([
        'Com os números completos, a Ajuda mostra aqui o limite de PE por turno, o que a Sanidade perde e as reações de defesa.',
      ])
    })
  })
})
