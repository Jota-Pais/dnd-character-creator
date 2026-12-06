import { describe, it, expect, afterEach, vi } from 'vitest'
import { EMPTY_DRAFT, type CharacterDraft, type ClassChoiceSelections, type ClassEntry } from '@rpg/rules/systems/dnd5e/types/character'
import { CLASSES, getClass, getSubclass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { BEGINNER_CLASSES } from '../../../../presentation/beginner'
import { describeChoiceChange } from '../../../../../../core/ui/creator/changeQuestion'
import { useCharacterStore } from '../../../../stores/characterStore'
import { STYLE_HELP, getSubclassLosses, isBlockPending, type ClassChoiceBlock } from '../classChoiceBlocks'
import {
  describeClassChange,
  getClassCatalog,
  getClassGains,
  getClassLosses,
  getClassStepView,
  getUpcomingFeatures,
} from '../useClassStepView'

const choices = (patch: Partial<ClassChoiceSelections> = {}): ClassChoiceSelections => ({ ...structuredClone(EMPTY_DRAFT.classChoices), ...patch })

/** Uma ficha só com a classe, o nível e o que o teste passa. */
function draftOf(classId: string, level: number, patch: Partial<CharacterDraft> = {}): CharacterDraft {
  return { ...structuredClone(EMPTY_DRAFT), class: classId, level, ...patch }
}

const added = (classId: string, level: number): ClassEntry => ({
  classId,
  level,
  classChoices: choices(),
  spellChoices: { cantrips: [], spells: [] },
  asiChoices: [],
  hpRolls: [],
})

const fighter = getClass('fighter')!
const blocksOf = (draft: CharacterDraft, help = false) => getClassStepView(draft, help).choices.blocks
const blockOf = (draft: CharacterDraft, key: string): ClassChoiceBlock => {
  const block = blocksOf(draft).find(item => item.key === key)
  if (!block) throw new Error(`sem a escolha ${key}`)
  return block
}
const option = (block: ClassChoiceBlock, value: string) => block.options.find(item => item.value === value)

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

describe('a lista das classes', () => {
  it('segue a ordem do livro, sem selo; com a Ajuda, as mais simples vêm primeiro, com o selo', () => {
    const plain = getClassCatalog(false)
    expect(plain.map(item => item.id)).toEqual(CLASSES.map(cls => cls.id))
    expect(plain.some(item => item.suggested)).toBe(false)

    const helped = getClassCatalog(true)
    const first = helped.slice(0, BEGINNER_CLASSES.size)
    expect(first.map(item => item.id).sort()).toEqual([...BEGINNER_CLASSES].sort())
    expect(first.every(item => item.suggested)).toBe(true)
    const rest = helped.slice(BEGINNER_CLASSES.size)
    expect(rest.some(item => item.suggested)).toBe(false)
    expect(rest.map(item => item.id)).toEqual(CLASSES.map(cls => cls.id).filter(id => !BEGINNER_CLASSES.has(id)))
  })
})

describe('o "Você ganha" da classe', () => {
  it('os pontos de vida com o dado e a média, as resistências, as perícias e a subclasse', () => {
    expect(getClassGains(fighter, null, 1)).toEqual([
      { label: 'Pontos de vida', value: '10 + mod. de Constituição no 1º nível; 1d10 (ou 6) + mod. de Constituição a cada nível depois' },
      { label: 'Resistências', value: 'testes de Força e Constituição' },
      { label: 'Perícias', value: '2 à escolha, na etapa Perícias e idiomas' },
      { label: 'Subclasse', value: 'Arquétipo Marcial, no 3º nível' },
    ])
  })

  it('a magia diz com que atributo e de quando; a subclasse que conjura diz por quem', () => {
    const magic = (classId: string, level: number, subclassId: string | null = null) => {
      const cls = getClass(classId)!
      const subclass = subclassId ? (getSubclass(cls, subclassId) ?? null) : null
      return getClassGains(cls, subclass, level).find(gain => gain.label === 'Magia')?.value
    }
    expect(magic('wizard', 1)).toBe('conjura com Inteligência; as magias se escolhem na etapa Magias')
    expect(magic('paladin', 1)).toBe('conjura com Carisma a partir do 2º nível')
    expect(magic('fighter', 3, 'eldritch-knight')).toBe('conjura pelo Cavaleiro Arcano, com Inteligência; as magias se escolhem na etapa Magias')
    expect(magic('fighter', 3, 'champion')).toBeUndefined()
  })

  it('os incrementos alcançados, um ou vários', () => {
    const asi = (level: number) => getClassGains(fighter, null, level).find(gain => gain.label === 'Incrementos')?.value
    expect(asi(3)).toBeUndefined()
    expect(asi(4)).toBe('no 4º nível, na etapa Atributos')
    expect(asi(8)).toBe('nos níveis 4º, 6º e 8º, na etapa Atributos')
  })

  it('a subclasse escolhida e ainda não alcançada não conta: nem magia, nem características', () => {
    const view = getClassStepView(draftOf('fighter', 2, { classChoices: choices({ subclass: 'eldritch-knight' }) }), false)
    expect(view.focus?.gains.some(gain => gain.label === 'Magia')).toBe(false)
    expect(view.focus?.features.map(feature => feature.name)).toEqual(['Estilo de Luta', 'Retomar o Fôlego', 'Surto de Ação'])
    expect(view.focus?.gainsTitle).toBe('Você ganha até o 2º nível')
  })
})

describe('os próximos níveis', () => {
  it('quatro níveis adiante, com a subclasse e os incrementos, que os dados não listam como característica', () => {
    expect(getUpcomingFeatures(fighter, null, 1)).toEqual([
      '2º nível: Surto de Ação',
      '3º nível: Arquétipo Marcial',
      '4º nível: Incremento no Valor de Habilidade',
      '5º nível: Ataque Extra',
    ])
  })

  it('a subclasse escolhida entra com o nome e as características dela', () => {
    expect(getUpcomingFeatures(fighter, 'champion', 2)).toEqual([
      '3º nível: Arquétipo Marcial (Campeão)',
      '3º nível: Crítico Aprimorado',
      '4º nível: Incremento no Valor de Habilidade',
      '5º nível: Ataque Extra',
      '6º nível: Incremento no Valor de Habilidade',
    ])
  })

  it('no 20º nível, nada depois', () => {
    expect(getUpcomingFeatures(fighter, 'champion', 20)).toEqual([])
  })
})

describe('a classe escolhida', () => {
  it('o nome, o texto, a faixa da Ajuda só nas mais simples e a característica que abre a escolha de baixo', () => {
    const plain = getClassStepView(draftOf('fighter', 1), false)
    expect(plain.focus).toMatchObject({ name: 'Guerreiro', lead: fighter.description, helpNote: null, gainsTitle: 'Você ganha no 1º nível' })
    expect(plain.focus?.features.map(({ name, choiceBelow }) => [name, choiceBelow])).toEqual([
      ['Estilo de Luta', true],
      ['Retomar o Fôlego', false],
    ])
    expect(plain.focus?.features.every(feature => feature.text.length > 0)).toBe(true)
    expect(getClassStepView(draftOf('fighter', 1), true).focus?.helpNote).toBe('Guerreiro é das classes mais simples para começar.')
    expect(getClassStepView(draftOf('wizard', 1), true).focus?.helpNote).toBeNull()
  })

  it('sem classe, só a lista', () => {
    const view = getClassStepView(structuredClone(EMPTY_DRAFT), false)
    expect(view).toMatchObject({ classId: null, focus: null, choices: { blocks: [] }, classLosses: [] })
  })
})

describe('as escolhas que a classe abre', () => {
  it('no 1º nível de uma classe só, cada uma à vista; acima, ou com outra classe, por nível', () => {
    expect(getClassStepView(draftOf('fighter', 1), false).choices.layout).toBe('flat')
    expect(getClassStepView(draftOf('fighter', 3), false).choices.layout).toBe('levels')
    const multiclass = draftOf('fighter', 2, { multiclass: true, additionalClasses: [added('rogue', 1)] })
    expect(getClassStepView(multiclass, false).choices.layout).toBe('levels')
  })

  it('o Estilo de Luta: rádio, a faixa da Ajuda e o toque que troca, sem gravar o mesmo de novo', () => {
    const block = blockOf(draftOf('fighter', 1), 'style:fighter')
    expect(block).toMatchObject({ level: 1, title: 'Estilo de Luta', kind: 'radio', counter: { chosen: 0, total: 1 }, needsChange: false })
    expect(block.options).toHaveLength(6)
    expect(block.help).toBeUndefined()
    expect(blocksOf(draftOf('fighter', 1), true)[0].help).toBe(STYLE_HELP)
    expect(block.patch('defense')).toEqual({ fightingStyle: 'defense' })

    const chosen = blockOf(draftOf('fighter', 1, { classChoices: choices({ fightingStyle: 'defense' }) }), 'style:fighter')
    expect(chosen).toMatchObject({ counter: { chosen: 1, total: 1 }, summary: 'Defesa' })
    expect(chosen.patch('defense')).toBeNull()
    expect(chosen.patch('archery')).toEqual({ fightingStyle: 'archery' })
  })

  it('pelo nível em que vêm, com o que a subclasse dá logo de cara', () => {
    const blocks = blocksOf(draftOf('fighter', 3))
    expect(blocks.map(block => [block.key, block.level])).toEqual([
      ['style:fighter', 1],
      ['subclass:fighter', 3],
    ])
    const subclass = blocks[1]
    expect(subclass.title).toBe('Arquétipo Marcial')
    expect(option(subclass, 'champion')?.note).toBe('No 3º nível: Crítico Aprimorado.')
    expect(subclass.patch('champion')).toEqual({ subclass: 'champion', subclassExtras: {} })
    expect(isBlockPending(subclass)).toBe(true)
  })

  it('o estilo que outra escolha já tem: a livre se bloqueia; a marcada pede a troca dos dois lados', () => {
    const champion = draftOf('fighter', 10, {
      classChoices: choices({ subclass: 'champion', fightingStyle: 'defense', progressionChoices: { 'champion-fighting-style-10': ['archery'] } }),
    })
    const slot = blockOf(champion, 'slot:champion-fighting-style-10')
    expect(option(slot, 'defense')).toMatchObject({ checked: false, disabled: true, reason: 'Você já tem este estilo: o mesmo não se escolhe duas vezes (p. 85).' })
    expect(slot.needsChange).toBe(false)

    const repeated: CharacterDraft = { ...champion, classChoices: { ...champion.classChoices, progressionChoices: { 'champion-fighting-style-10': ['defense'] } } }
    for (const key of ['style:fighter', 'slot:champion-fighting-style-10']) {
      const block = blockOf(repeated, key)
      expect(block.needsChange).toBe(true)
      expect(option(block, 'defense')).toMatchObject({ checked: true, disabled: false })
      expect(option(block, 'defense')?.reason).toMatch(/troque por outro/)
      expect(isBlockPending(block)).toBe(true)
    }
  })

  it('a invocação sem o pré-requisito: marcada, pede a troca; livre, se bloqueia com o motivo', () => {
    const warlock = draftOf('warlock', 3, {
      classChoices: choices({
        subclass: 'the-fiend',
        progressionChoices: { 'warlock-pact-boon-3': ['pact-of-the-tome'], 'warlock-invocations-2': ['lamina-sedenta', 'explosao-agonizante'] },
      }),
    })
    const blocks = blocksOf(warlock)
    expect(blocks.map(block => block.key)).toEqual([
      'subclass:warlock',
      'slot:warlock-invocations-2',
      'slot:warlock-pact-boon-3',
      'slot:warlock-pact-tome-cantrips-3',
    ])
    const invocations = blocks[1]
    expect(invocations).toMatchObject({ kind: 'checkbox', counter: { chosen: 2, total: 2 }, needsChange: true, limitReason: 'Já são 2: desmarque uma para trocar.' })
    expect(option(invocations, 'lamina-sedenta')).toMatchObject({
      checked: true,
      disabled: false,
      reason: 'Sem o pré-requisito: requer Pacto da Lâmina (Dádiva do Pacto, 3º nível). Não vale até ser cumprido.',
      note: 'Pré-requisito: 5° nível, característica Pacto da Lâmina.',
    })
    expect(option(invocations, 'sorvedor-de-vida')).toMatchObject({ checked: false, disabled: true, reason: 'Requer Pacto da Lâmina (Dádiva do Pacto, 3º nível).' })
    // A de caixa marca e desmarca; cheia, a nova não entra.
    expect(invocations.patch('lamina-sedenta')).toEqual({
      progressionChoices: { 'warlock-pact-boon-3': ['pact-of-the-tome'], 'warlock-invocations-2': ['explosao-agonizante'] },
    })
    expect(invocations.patch('armadura-de-sombras')).toBeNull()
  })

  it('a mesma invocação em outro nível: a livre se bloqueia, a marcada avisa sem pedir troca', () => {
    const warlock = draftOf('warlock', 5, {
      classChoices: choices({ subclass: 'the-fiend', progressionChoices: { 'warlock-invocations-2': ['explosao-agonizante', 'armadura-de-sombras'] } }),
    })
    expect(option(blockOf(warlock, 'slot:warlock-invocations-5'), 'explosao-agonizante')).toMatchObject({
      disabled: true,
      reason: 'Já escolhida no 2º nível.',
    })
    const twice: CharacterDraft = {
      ...warlock,
      classChoices: { ...warlock.classChoices, progressionChoices: { ...warlock.classChoices.progressionChoices, 'warlock-invocations-5': ['explosao-agonizante'] } },
    }
    const second = blockOf(twice, 'slot:warlock-invocations-5')
    expect(option(second, 'explosao-agonizante')).toMatchObject({ checked: true, reason: 'Também escolhida no 2º nível.' })
    expect(second.needsChange).toBe(false)
    // O de 1 é rádio: o toque na marcada não muda nada.
    expect(second.kind).toBe('radio')
    expect(second.patch('explosao-agonizante')).toBeNull()
  })
})

describe('o que cada troca apaga', () => {
  it('a subclasse: as escolhas que ela abriu e, quando a troca muda quem conjura, as magias', () => {
    const knowledge = choices({ subclass: 'knowledge-domain', subclassExtras: { skills: ['arcana', 'history'], languages: ['elvish', 'dwarvish'] } })
    const cleric = { cls: getClass('cleric')!, level: 1, choices: knowledge, spellChoices: { cantrips: ['light'], spells: ['bless'] } }
    expect(getSubclassLosses(cleric, 'life-domain')).toEqual(['2 perícias', '2 idiomas'])
    expect(getSubclassLosses(cleric, 'knowledge-domain')).toEqual([])

    const knight = { cls: fighter, level: 3, choices: choices({ subclass: 'eldritch-knight' }), spellChoices: { cantrips: ['fire-bolt', 'light'], spells: ['shield'] } }
    expect(getSubclassLosses(knight, 'champion')).toEqual(['as magias escolhidas'])
    expect(getSubclassLosses({ ...knight, spellChoices: { cantrips: [], spells: [] } }, 'champion')).toEqual([])
  })

  it('a troca de subclasse na store apaga o que a lista diz, e só isso', () => {
    vi.useFakeTimers()
    const cases: { draft: CharacterDraft; key: string; to: string }[] = [
      {
        draft: draftOf('cleric', 1, {
          classChoices: choices({ subclass: 'knowledge-domain', subclassExtras: { skills: ['arcana', 'history'], languages: ['elvish', 'dwarvish'] } }),
          spellChoices: { cantrips: ['light'], spells: ['bless'] },
        }),
        key: 'subclass:cleric',
        to: 'life-domain',
      },
      {
        draft: draftOf('fighter', 3, { classChoices: choices({ subclass: 'eldritch-knight' }), spellChoices: { cantrips: ['fire-bolt', 'light'], spells: ['shield'] } }),
        key: 'subclass:fighter',
        to: 'champion',
      },
    ]
    for (const { draft, key, to } of cases) {
      const block = blockOf(draft, key)
      const losses = block.losses(to)
      useCharacterStore.setState({ draft: structuredClone(draft) })
      useCharacterStore.getState().updateClassChoices(block.patch(to)!)
      const after = useCharacterStore.getState().draft
      const extrasLost = JSON.stringify(after.classChoices.subclassExtras) !== JSON.stringify(draft.classChoices.subclassExtras)
      const spellsLost = JSON.stringify(after.spellChoices) !== JSON.stringify(draft.spellChoices)
      expect(extrasLost).toBe(losses.some(loss => /perícia|idioma|ferramenta|truque/.test(loss)))
      expect(spellsLost).toBe(losses.includes('as magias escolhidas'))
      expect(after.classChoices.subclass).toBe(to)
    }
  })

  it('a classe: tudo o que dependia dela, por extenso', () => {
    const full = draftOf('fighter', 5, {
      classChoices: choices({
        subclass: 'eldritch-knight',
        fightingStyle: 'defense',
        skills: ['athletics', 'perception'],
        progressionChoices: { anything: ['x'] },
      }),
      spellChoices: { cantrips: ['fire-bolt'], spells: [] },
      equipment: structuredClone(COMPLETE_DRAFT.equipment),
      asiChoices: [{ kind: 'asi', abilities: ['STR', 'STR'] }],
      multiclass: true,
      additionalClasses: [added('rogue', 1)],
    })
    expect(getClassLosses(full).map(loss => loss.text)).toEqual([
      'a subclasse (Cavaleiro Arcano)',
      'o Estilo de Luta (Defesa)',
      'as escolhas por nível',
      'as perícias da classe',
      'as magias escolhidas',
      'o equipamento escolhido',
      'os aprimoramentos',
      'a classe adicionada (Ladino)',
    ])
    expect(getClassLosses(draftOf('fighter', 1))).toEqual([])
    expect(getClassLosses(structuredClone(EMPTY_DRAFT))).toEqual([])
  })

  it('o setClass da store só mexe no que a lista conhece: campo novo apagado ali entra nela', () => {
    vi.useFakeTimers()
    const full = draftOf('fighter', 5, {
      classChoices: choices({ subclass: 'champion', fightingStyle: 'defense', skills: ['athletics', 'perception'] }),
      spellChoices: { cantrips: ['fire-bolt'], spells: [] },
      equipment: structuredClone(COMPLETE_DRAFT.equipment),
      asiChoices: [{ kind: 'asi', abilities: ['STR', 'STR'] }],
      multiclass: true,
      additionalClasses: [added('rogue', 1)],
    })
    useCharacterStore.setState({ draft: structuredClone(full) })
    useCharacterStore.getState().setClass('wizard')
    const after = useCharacterStore.getState().draft
    const changed = (Object.keys(full) as (keyof CharacterDraft)[]).filter(key => JSON.stringify(after[key]) !== JSON.stringify(full[key]))
    expect(changed.filter(key => key !== 'class').sort()).toEqual([...new Set(getClassLosses(full).map(loss => loss.key))].sort())
    expect(getClassLosses(after)).toEqual([])
  })

  it('as perguntas dizem de quem para quem, o que se perde e os dois verbos', () => {
    expect(describeClassChange('Guerreiro', 'Mago', ['a subclasse (Campeão)', 'os aprimoramentos'])).toEqual({
      title: 'Trocar Guerreiro por Mago?',
      text: 'Trocar de classe apaga o que depende dela: a subclasse (Campeão) e os aprimoramentos.',
      confirmLabel: 'Trocar por Mago',
      cancelLabel: 'Manter Guerreiro',
    })
    expect(describeChoiceChange('Domínio do Conhecimento', 'Domínio da Vida', ['2 perícias', '2 idiomas'])).toEqual({
      title: 'Trocar Domínio do Conhecimento por Domínio da Vida?',
      text: 'A troca apaga o que dependia da escolha anterior: 2 perícias e 2 idiomas.',
      confirmLabel: 'Trocar por Domínio da Vida',
      cancelLabel: 'Manter Domínio do Conhecimento',
    })
  })
})
