import { describe, it, expect } from 'vitest'
import { EMPTY_DRAFT, type AsiChoice, type CharacterDraft, type ClassEntry } from '@rpg/rules/systems/dnd5e/types/character'
import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import { getAllFeats } from '@rpg/rules/systems/dnd5e/utils/featUtils'
import { getImprovementsView, getModePart, isPartPending, type ImprovementSlotView } from '../improvementsView'
import { flattenRuleText, getFeatOptions } from '../featView'

const draftOf = (patch: Partial<CharacterDraft> = {}): CharacterDraft => ({ ...structuredClone(EMPTY_DRAFT), ...patch })
const fighter = (level: number, asiChoices: AsiChoice[] = [], patch: Partial<CharacterDraft> = {}) =>
  draftOf({ class: 'fighter', level, asiChoices, ...patch })
const variantHuman = (patch: Partial<CharacterDraft> = {}) => draftOf({ race: 'human', subrace: 'variant-human', ...patch })
const scores = (patch: Partial<CharacterDraft['abilityScores']>) => ({ STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10, ...patch })
const extraClass = (classId: string, level: number, asiChoices: AsiChoice[] = []): ClassEntry => ({
  classId,
  level,
  classChoices: structuredClone(EMPTY_DRAFT.classChoices),
  spellChoices: structuredClone(EMPTY_DRAFT.spellChoices),
  asiChoices,
  hpRolls: [],
})

function slotsOf(draft: CharacterDraft): ImprovementSlotView[] {
  const view = getImprovementsView(draft)
  if (!view) throw new Error('a seção não apareceu')
  return view.slots
}
const only = (draft: CharacterDraft) => slotsOf(draft)[0]
const pending = (slot: ImprovementSlotView) => isPartPending(getModePart(slot, slot.defaultMode))
const item = (slot: ImprovementSlotView, mode: 'plus2' | 'split', value: string) => slot.asi![mode].picks.items.find(i => i.value === value)!

describe('os espaços da seção Aprimoramentos', () => {
  it('não aparece sem incremento alcançado nem talento da raça', () => {
    expect(getImprovementsView(fighter(3))).toBeNull()
    expect(getImprovementsView(draftOf({ race: 'human', class: 'wizard', level: 3 }))).toBeNull()
  })

  it('o humano variante: o talento da raça, sem o +2 e o +1 em dois, já no modo talento', () => {
    const view = getImprovementsView(variantHuman())!
    expect(view.slots).toHaveLength(1)
    const [slot] = view.slots
    expect(slot).toMatchObject({ key: 'race-feat', owner: { kind: 'race' }, meta: 'Humano (Variante)', title: 'Talento', savedMode: 'feat', defaultMode: 'feat', asi: null })
    expect(slot.feat.counter).toEqual({ chosen: 0, total: 1 })
    expect(slot.feat.options).toHaveLength(getAllFeats().length)
    expect(view.firstPending).toBe('race-feat')
  })

  it('um espaço por incremento alcançado, na ordem da ficha, com o nível em cima', () => {
    const view = getImprovementsView(fighter(6))!
    expect(view.slots.map(slot => [slot.key, slot.meta, slot.title])).toEqual([
      ['asi:fighter:0', '4º nível', 'Incremento no Valor de Habilidade'],
      ['asi:fighter:1', '6º nível', 'Incremento no Valor de Habilidade'],
    ])
    // O espaço vazio não tem modo: a tela começa pelo "O que o incremento dá".
    expect(view.slots.map(slot => [slot.savedMode, slot.defaultMode])).toEqual([[null, null], [null, null]])
    expect(view.firstPending).toBe('asi:fighter:0')
  })

  it('na multiclasse, cada incremento diz de que classe é, a inicial primeiro', () => {
    const draft = fighter(8, [], { additionalClasses: [extraClass('wizard', 4)] })
    expect(slotsOf(draft).map(slot => [slot.meta, slot.owner])).toEqual([
      ['4º nível de Guerreiro', { kind: 'class', classId: 'fighter', primary: true, index: 0 }],
      ['4º nível de Mago', { kind: 'class', classId: 'wizard', primary: false, index: 0 }],
    ])
  })

  it('o incremento guarda o modo nos atributos: [a, a] é o +2, um ou dois diferentes, o +1 em dois', () => {
    const plus2 = only(fighter(4, [{ kind: 'asi', abilities: ['STR', 'STR'] }]))
    expect([plus2.savedMode, plus2.asi!.plus2.counter, plus2.asi!.plus2.summary]).toEqual(['plus2', { chosen: 1, total: 1 }, '+2 em Força'])
    expect(pending(plus2)).toBe(false)

    const split = only(fighter(4, [{ kind: 'asi', abilities: ['DEX', 'CON'] }]))
    expect([split.savedMode, split.asi!.split.counter, split.asi!.split.summary]).toEqual([
      'split', { chosen: 2, total: 2 }, '+1 em Destreza e +1 em Constituição',
    ])
    expect(pending(split)).toBe(false)

    const half = only(fighter(4, [{ kind: 'asi', abilities: ['DEX'] }]))
    expect([half.savedMode, half.asi!.split.counter, half.asi!.split.summary]).toEqual(['split', { chosen: 1, total: 2 }, '+1 em Destreza'])
    expect(pending(half)).toBe(true)

    // Sem atributo, a ficha não diz se é o +2 ou o +1 em dois: a tela começa no +2.
    const empty = only(fighter(4, [{ kind: 'asi', abilities: [] }]))
    expect([empty.savedMode, empty.defaultMode]).toEqual([null, 'plus2'])
    expect(pending(empty)).toBe(true)
  })

  it('o teto de 20 conta a raça e os outros incrementos, com o motivo em cada atributo apagado', () => {
    // Força 17 + 2 do meio-orc = 19: cabe o +1, não o +2.
    const slot = only(fighter(4, [], { race: 'half-orc', abilityMethod: 'custom', abilityScores: scores({ STR: 17 }) }))
    expect(item(slot, 'plus2', 'STR')).toMatchObject({ disabled: true, reason: 'Com +2 passaria de 20, o máximo do incremento.' })
    expect(item(slot, 'split', 'STR')).toMatchObject({ disabled: false, reason: undefined })

    // Com o outro incremento em Força, este já não cabe nem o +1.
    const [, second] = slotsOf(fighter(6, [{ kind: 'asi', abilities: ['STR', 'DEX'] }], { race: 'half-orc', abilityScores: scores({ STR: 17 }) }))
    expect(item(second, 'split', 'STR')).toMatchObject({ disabled: true, reason: 'Com +1 passaria de 20, o máximo do incremento.' })
  })

  it('o marcado que passa de 20 fica marcado, com o motivo, e pede a troca', () => {
    const slot = only(fighter(4, [{ kind: 'asi', abilities: ['STR', 'STR'] }], { race: 'half-orc', abilityScores: scores({ STR: 17 }) }))
    expect(item(slot, 'plus2', 'STR')).toMatchObject({ checked: true, disabled: false, reason: 'Com o +2 passa de 20: troque por outro atributo.' })
    expect(slot.asi!.plus2.needsChange).toBe(true)
    expect(pending(slot)).toBe(true)
  })
})

describe('o talento de um espaço', () => {
  it('a lista: o texto numa linha, o +1 e o pré-requisito na nota', () => {
    const options = getFeatOptions(null, [])
    const byId = (id: string) => options.find(option => option.value === id)!
    expect(byId('atleta').note).toBe('+1 em Força ou Destreza.')
    expect(byId('resiliente').note).toBe('+1 em um atributo à sua escolha.')
    expect(byId('duelista-defensivo').note).toBe('Pré-requisito: Destreza 13 ou maior.')
    expect(byId('maestria-em-armadura-pesada').note).toBe('+1 em Força. Pré-requisito: Proficiência em armadura pesada.')
    expect(byId('sortudo').note).toBeUndefined()
    expect(byId('adepto-marcial').line).toContain('• Você aprende duas manobras')
    expect(flattenRuleText('## Título\nUm **negrito**.\n\n- item')).toBe('Um negrito. • item')
  })

  it('o talento de outro espaço fica apagado, com onde ele está e a regra da p. 167', () => {
    const [, second] = slotsOf(fighter(6, [{ kind: 'feat', featId: 'alerta' }, { kind: 'feat', featId: 'adepto-elemental' }]))
    expect(second.feat.options.find(option => option.value === 'alerta')).toMatchObject({
      disabled: true,
      reason: 'Já está na ficha, no Incremento do 4º nível: cada talento só se escolhe uma vez (p. 167).',
    })
    const [first] = slotsOf(fighter(6, [{ kind: 'feat', featId: 'alerta' }, { kind: 'feat', featId: 'adepto-elemental' }]))
    expect(first.feat.options.find(option => option.value === 'adepto-elemental')?.reason).toBe(
      'Já está na ficha, no Incremento do 6º nível: o livro deixa repetir este talento (p. 167), mas a ficha guarda cada talento uma vez só.',
    )
  })

  it('o talento repetido: o espaço de depois pede a troca, e o de antes fica como está', () => {
    const [race, asi] = slotsOf(variantHuman({ class: 'fighter', level: 4, raceChoices: { feat: 'sortudo' }, asiChoices: [{ kind: 'feat', featId: 'sortudo' }] }))
    expect(race.feat.repeated).toBeNull()
    expect(race.feat.needsChange).toBe(false)
    // O título do espaço da raça já é "Talento": o resumo é só o nome.
    expect([race.feat.summary, asi.feat.summary]).toEqual(['Sortudo', 'Talento: Sortudo'])
    expect(asi.feat.repeated).toBe('Este talento já está na ficha, no talento da raça: cada talento só se escolhe uma vez (p. 167). Troque por outro.')
    expect(asi.feat.needsChange).toBe(true)
    expect(getImprovementsView(variantHuman({ class: 'fighter', level: 4, raceChoices: { feat: 'sortudo' }, asiChoices: [{ kind: 'feat', featId: 'sortudo' }] }))?.firstPending).toBe('asi:fighter:0')
  })

  it('o +1 à escolha conta no espaço, e o resumo o diz', () => {
    const open = only(fighter(4, [{ kind: 'feat', featId: 'resiliente' }]))
    expect(open.feat.counter).toEqual({ chosen: 1, total: 2 })
    expect(open.feat.summary).toBe('Talento: Resiliente')
    expect(open.feat.chosen?.increase?.items).toHaveLength(6)
    expect(open.feat.chosen?.increase?.label).toBe('Atributo que ganha +1 do talento Resiliente')
    expect(pending(open)).toBe(true)

    const done = only(fighter(4, [{ kind: 'feat', featId: 'resiliente', abilities: ['CON'] }]))
    expect(done.feat.counter).toEqual({ chosen: 2, total: 2 })
    expect(done.feat.summary).toBe('Talento: Resiliente, +1 em Constituição')
    expect(pending(done)).toBe(false)
  })

  it('o +1 de um atributo só é texto; o que falta (o arquivo de antes) ou passa de 20 vira pílula', () => {
    const actor = only(fighter(4, [{ kind: 'feat', featId: 'ator', abilities: ['CHA'] }])).feat.chosen!
    expect(actor.fixedIncrease).toBe('+1 em Carisma.')
    expect(actor.increase).toBeNull()

    const old = only(fighter(4, [{ kind: 'feat', featId: 'ator' }])).feat
    expect(old.chosen?.fixedIncrease).toBeNull()
    expect(old.chosen?.increase?.items.map(i => [i.value, i.checked])).toEqual([['CHA', false]])
    expect(old.counter).toEqual({ chosen: 1, total: 2 })

    // Carisma 18 + 2 do meio-elfo = 20: o +1 do Ator passa do teto.
    const over = only(fighter(4, [{ kind: 'feat', featId: 'ator', abilities: ['CHA'] }], { race: 'half-elf', abilityScores: scores({ CHA: 18 }) })).feat
    expect(over.chosen?.fixedIncrease).toBeNull()
    expect(over.chosen?.increase?.items[0]).toMatchObject({ checked: true, reason: 'Com o +1 passa de 20, o máximo: troque o atributo ou o talento.' })
    expect(over.needsChange).toBe(true)
  })

  it('o +1 do talento da raça não tem teto: entra no bônus da raça', () => {
    const race = only(variantHuman({ raceChoices: { feat: 'atleta' }, abilityScores: scores({ STR: 18 }) })).feat.chosen!
    expect(race.increase?.items.every(i => i.reason === undefined && !i.disabled)).toBe(true)
  })

  it('o Mestre de Armas: quatro armas, com as que você já sabe usar apagadas', () => {
    const wizard = (selections: string[]) =>
      only(draftOf({ class: 'wizard', level: 4, asiChoices: [{ kind: 'feat', featId: 'mestre-de-armas', abilities: ['DEX'] }], featSelections: { 'mestre-de-armas': { weapons: selections } } })).feat
    const empty = wizard([])
    const [weapons] = empty.chosen!.choices
    expect(weapons).toMatchObject({ key: 'weapons', title: 'Armas', kind: 'checkbox', counter: { chosen: 0, total: 4 }, limitReason: 'Já são 4: desmarque uma para trocar.' })
    expect(weapons.options.find(o => o.value === 'dagger')).toMatchObject({ disabled: true, reason: 'Apagadas: você já tem proficiência com elas.' })
    expect(weapons.options.find(o => o.value === 'longsword')).toMatchObject({ disabled: false, reason: undefined })
    expect(weapons.patch('longsword')).toEqual({ weapons: ['longsword'] })
    expect(empty.counter).toEqual({ chosen: 2, total: 6 })

    const full = wizard(['longsword', 'rapier', 'shortsword', 'longbow'])
    expect(full.counter).toEqual({ chosen: 6, total: 6 })
    expect(full.chosen!.choices[0].patch('greatsword')).toBeNull()
    expect(full.chosen!.choices[0].patch('rapier')).toEqual({ weapons: ['longsword', 'shortsword', 'longbow'] })
  })

  it('o Adepto Marcial com o Mestre de Batalha: as manobras do arquétipo somem, e a repetida pede a troca', () => {
    const battleMaster = (maneuvers: string[]) =>
      only(
        fighter(4, [{ kind: 'feat', featId: 'adepto-marcial' }], {
          classChoices: { ...structuredClone(EMPTY_DRAFT.classChoices), subclass: 'battle-master', progressionChoices: { 'battle-master-maneuvers-3': ['aparar', 'ataque-ameacador', 'ataque-de-encontrao'] } },
          featSelections: { 'adepto-marcial': { maneuvers } },
        }),
      ).feat
    const [fresh] = battleMaster([]).chosen!.choices
    expect(fresh.description).toBe('Da lista do Mestre de Batalha. As que você já conhece pelo arquétipo não aparecem.')
    expect(fresh.options.some(o => o.value === 'aparar')).toBe(false)

    const repeated = battleMaster(['aparar'])
    const [maneuvers] = repeated.chosen!.choices
    expect(maneuvers.options.find(o => o.value === 'aparar')).toMatchObject({ checked: true, reason: 'Você já a conhece pelo Mestre de Batalha: troque por outra.' })
    expect(maneuvers.needsChange).toBe(true)
    expect(repeated.needsChange).toBe(true)
  })

  it('o Adepto Elemental: um tipo de dano entre os cinco, e o marcado de novo não muda nada', () => {
    const elemental = (damageType?: 'fire') =>
      only(fighter(4, [{ kind: 'feat', featId: 'adepto-elemental' }], { featSelections: { 'adepto-elemental': damageType ? { damageType } : {} } })).feat.chosen!.choices[0]
    const fresh = elemental()
    expect(fresh.options.map(o => o.name)).toEqual(['Ácido', 'Elétrico', 'Fogo', 'Frio', 'Trovejante'])
    expect(fresh.patch('fire')).toEqual({ damageType: 'fire' })
    expect(elemental('fire').patch('fire')).toBeNull()
  })

  it('o que o talento pede em outra etapa fica numa nota', () => {
    const elsewhere = (featId: string, abilities?: AbilityScore[]) =>
      only(fighter(4, [{ kind: 'feat', featId, abilities }])).feat.chosen!
    expect(elsewhere('perito').elsewhere).toBe('O talento pede as 3 perícias ou ferramentas em Perícias e idiomas.')
    expect(elsewhere('perito').choices).toEqual([])
    const linguist = elsewhere('poliglota', ['INT'])
    expect([linguist.fixedIncrease, linguist.elsewhere]).toEqual(['+1 em Inteligência.', 'O talento pede os 3 idiomas em Perícias e idiomas.'])
    expect(elsewhere('iniciado-em-magia').elsewhere).toBe('O talento pede a classe e as magias em Magias.')
    expect(elsewhere('sortudo').elsewhere).toBeNull()
  })

  it('o primeiro pendente é o primeiro espaço que falta, no modo da tela', () => {
    expect(getImprovementsView(fighter(6, [{ kind: 'asi', abilities: ['STR', 'STR'] }]))?.firstPending).toBe('asi:fighter:1')
    expect(getImprovementsView(fighter(6, [{ kind: 'asi', abilities: ['STR', 'STR'] }, { kind: 'feat', featId: 'sortudo' }]))?.firstPending).toBeNull()
  })
})
