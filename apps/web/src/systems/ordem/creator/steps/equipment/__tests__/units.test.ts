import { describe, it, expect } from 'vitest'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { completeDraft } from '@rpg/rules/test/ordemFixtures'
import { getKnownRituals } from '../knownRituals'
import { ABOVE_IV } from '../unitIssues'
import { getUnitView } from '../units'
import { getFirstPending } from '../useEquipmentStepView'
import { geared, recruit } from './drafts'

const choiceOf = (draft: OrdemCharacterDraft, uid: string, key: string) => getUnitView(draft, uid, false).choices.find(choice => choice.key === key)!
const click = (draft: OrdemCharacterDraft, uid: string, key: string, value: string): OrdemCharacterDraft => ({
  ...draft,
  ...choiceOf(draft, uid, key).patch(draft, value),
})

/** Um Ocultista de NEX 5% com a Faca Ritualística, na patente que libera item amaldiçoado. */
const ritualist = () => completeDraft({ class: 'occultist', nex: 5, patente: 'agente-especial', equipmentChoices: ['faca'], equipmentCurses: { faca: ['ritualistica'] } })

describe('o cartão da unidade', () => {
  it('o clique numa escolha da unidade, um rádio: a outra opção troca a marcada, e a marcada continua marcada', () => {
    const draft = geared()
    const swapped = click(draft, 'vestimenta', 'accessory:vestimenta:0', 'stealth')
    expect(swapped.accessorySkillChoices.vestimenta).toEqual(['stealth', 'intimidation'])
    expect(click(draft, 'amarras-elemento', 'element:amarras-elemento', 'death').equipmentElementChoices).toEqual({ 'amarras-elemento': 'death' })
    // Tocar na marcada não a desmarca (a tela nem grava: `UnitChoices`), e a escolha não volta a faltar.
    expect(click(draft, 'vestimenta', 'accessory:vestimenta:0', 'diplomacy').accessorySkillChoices.vestimenta).toEqual(['diplomacy', 'intimidation'])
    expect(click(draft, 'kit-pericia', 'kit:kit-pericia', 'medicine').kitSkillChoices).toEqual(draft.kitSkillChoices)
    expect(click(draft, 'faca#2', 'curseChoice:faca#2:antielemento', 'blood').equipmentCurseChoices).toEqual(draft.equipmentCurseChoices)
    expect(getFirstPending(click(draft, 'vestimenta', 'accessory:vestimenta:0', 'diplomacy'))).toBe(getFirstPending(draft))
  })

  it('o elemento do item, com cada um dos quatro elementos paranormais', () => {
    const element = choiceOf(geared(), 'amarras-elemento', 'element:amarras-elemento')
    expect(element.title).toBe('Elemento do item')
    expect(element.options.map(option => option.value).sort()).toEqual(['blood', 'death', 'energy', 'knowledge'])
    expect(element.options.filter(option => option.checked).map(option => option.value)).toEqual(['energy'])
    expect(element.options.every(option => option.element === option.value)).toBe(true)
  })

  it('a perícia do acessório: Luta e Pontaria não estão na lista, e a que veio de fora fica marcada, com o motivo', () => {
    const free = choiceOf(recruit(['utensilio']), 'utensilio', 'accessory:utensilio:0')
    expect(free).toMatchObject({ title: 'Perícia (+2)', counter: { chosen: 0, total: 1 }, needsChange: false, layout: 'picks' })
    expect(free.options.map(option => option.value)).not.toContain('fighting')
    expect(free.options.map(option => option.value)).not.toContain('aim')
    const stray = choiceOf(recruit(['utensilio'], { accessorySkillChoices: { utensilio: ['fighting'] } }), 'utensilio', 'accessory:utensilio:0')
    expect(stray.needsChange).toBe(true)
    expect(stray.options.at(-1)).toEqual({ value: 'fighting', name: 'Luta', checked: true, reason: 'Um acessório não beneficia Luta nem Pontaria.' })
  })

  it('a Ritualística: o ritual guardado é opcional, entre os que você conhece, com o custo', () => {
    const draft = ritualist()
    const known = getKnownRituals(draft)
    expect(known.length).toBeGreaterThan(0)
    const stored = choiceOf(draft, 'faca', 'stored:faca')
    expect(stored).toMatchObject({ title: 'Ritual armazenado (Ritualística)', summary: 'Nenhum', counter: { chosen: 1, total: 1 }, needsChange: false })
    expect(stored.options[0]).toEqual({ value: 'none', name: 'Nenhum', checked: true })
    expect(stored.options.slice(1).map(option => option.name)).toEqual(known.map(ritual => ritual.name))
    expect(stored.options[1].line).toMatch(/^1º círculo · \d+ PE$/)

    const chosen = click(draft, 'faca', 'stored:faca', known[0].id)
    expect(chosen.equipmentCurseChoices).toEqual({ 'faca:ritualistica': known[0].id })
    expect(choiceOf(chosen, 'faca', 'stored:faca').summary).toBe(known[0].name)
    expect(click(chosen, 'faca', 'stored:faca', 'none').equipmentCurseChoices).toEqual({})
    // O que não se conhece mais (o ritual trocado na etapa Rituais) fica marcado, com o motivo.
    const forgotten = choiceOf({ ...chosen, ritualChoices: [] }, 'faca', 'stored:faca')
    expect(forgotten.needsChange).toBe(true)
    expect(forgotten.options.at(-1)).toMatchObject({ value: known[0].id, checked: true, reason: 'Você não conhece este ritual.' })
  })

  it('a Lâmina Maldita: a perícia de ataque, a da arma ou Ocultismo, e a Ajuda faz a conta com a escolhida', () => {
    const draft = completeDraft({ class: 'occultist', nex: 10, trilha: 'paranormal-blade', equipmentChoices: ['faca'] })
    const skill = choiceOf(draft, 'faca', 'weaponSkill:faca')
    expect(skill).toMatchObject({ title: 'Perícia de ataque', summary: 'Luta', needsChange: false })
    expect(skill.options.map(option => [option.name, option.checked])).toEqual([
      ['Luta', true],
      ['Ocultismo', false],
    ])
    const occult = click(draft, 'faca', 'weaponSkill:faca', 'occultism')
    expect(occult.weaponSkillChoices).toEqual({ faca: 'occultism' })
    // M25: o Ocultismo só vale com a arma amaldiçoada pelo ritual (p. 35); a linha da arma fica.
    expect(getUnitView(occult, 'faca', true).help).toMatch(/^Ataque: Luta .+\. Com Amaldiçoar Arma: Ocultismo /)
    expect(click(occult, 'faca', 'weaponSkill:faca', 'auto').weaponSkillChoices).toEqual({})

    // Sem a Lâmina Maldita, a escolha guardada fica marcada, com o motivo; e sem ela, nada aparece.
    expect(getUnitView(recruit(['faca']), 'faca', false).choices).toEqual([])
    const stale = choiceOf(recruit(['faca'], { weaponSkillChoices: { faca: 'occultism' } }), 'faca', 'weaponSkill:faca')
    expect(stale.needsChange).toBe(true)
    expect(stale.options[1]).toMatchObject({ checked: true, reason: 'Sem a Lâmina Maldita, o ataque é de Luta.' })
  })

  it('a maldição que não vale e as modificações que não combinam viram aviso no cartão', () => {
    const wrong = getUnitView(geared({ equipmentCurses: { faca: ['regenerativa'], 'faca#2': ['antielemento'] } }), 'faca', false)
    expect(wrong.warnings).toContain('A maldição Regenerativa não vale para esse item: tire-a em Modificar.')
    const opposed = getUnitView(geared({ equipmentCurses: { faca: ['lancinante', 'ritualistica'], 'faca#2': ['antielemento'] } }), 'faca', false)
    expect(opposed.warnings).toContain('Lancinante e Ritualística são de elementos opostos, Conhecimento e Sangue: tire uma em Modificar (p. 144).')
    const excluded = getUnitView(recruit(['protecao-leve'], { patente: 'agente-especial', equipmentModifications: { 'protecao-leve': ['reforcada', 'discreta-protecao'] } }), 'protecao-leve', false)
    expect(excluded.warnings).toContain('Reforçada e Discreta não combinam no mesmo item: tire uma em Modificar (p. 62).')
    // M19: a modificação que não vale para o item e a desconhecida; a unidade abre a folha para tirá-las.
    const misplaced = getUnitView(recruit(['corda'], { equipmentModifications: { corda: ['mira-laser', 'turbinada'] } }), 'corda', false)
    expect(misplaced.warnings).toEqual([
      'A modificação Mira Laser não vale para esse item: tire-a em Modificar.',
      'A modificação desconhecida (turbinada) não vale: tire-a em Modificar.',
    ])
    expect(misplaced.modifiable).toBe(true)
    expect(getUnitView(recruit(['corda']), 'corda', false).modifiable).toBe(false)
  })

  it('acima de IV: o cartão mostra a categoria sem teto e avisa; a redução que a traz a IV vale (p. 53)', () => {
    const over = { patente: 'agente-elite' as const, equipmentModifications: { 'protecao-pesada': ['antibombas', 'blindada', 'reforcada'] } }
    const heavy = getUnitView(recruit(['protecao-pesada'], over), 'protecao-pesada', false)
    expect(heavy.category).toBe('Categoria V')
    expect(heavy.breakdown).toBe('II do item, +III de modificações')
    expect(heavy.warnings).toContain(ABOVE_IV)
    const backpack = getUnitView(
      completeDraft({ class: 'specialist', nex: 15, equipmentChoices: ['protecao-pesada'], utilityBackpackItem: 'protecao-pesada', ...over }, { powers: ['utility-backpack'] }),
      'protecao-pesada',
      false,
    )
    expect(backpack.category).toBe('Categoria IV')
    expect(backpack.breakdown).toBe('II do item, +III de modificações, −I (Mochila de Utilidades)')
    expect(backpack.warnings).not.toContain(ABOVE_IV)
  })

  it('a arma sem proficiência avisa a penalidade', () => {
    const view = getUnitView(completeDraft({ class: 'occultist', nex: 5, equipmentChoices: ['katana'] }), 'katana', false)
    expect(view.warnings).toContain('Sem proficiência: −2d20 nos testes de ataque com ela (p. 54).')
  })

  it('o item que o app não conhece: só o "Remover", com o motivo', () => {
    expect(getUnitView(recruit(['canhao']), 'canhao', false)).toMatchObject({
      label: 'canhao',
      known: false,
      modifiable: false,
      choices: [],
      warnings: ['O app não conhece o item canhao: remova-o.'],
    })
  })

  it('os poderes que marcam o item: A Favorita na arma, as Ferramentas Favoritas no resto', () => {
    const annihilator = completeDraft({ class: 'combatant', nex: 10, trilha: 'annihilator', equipmentChoices: ['katana', 'faca', 'utensilio'] })
    expect(getUnitView(annihilator, 'katana', false).powers.map(power => [power.value, power.name, power.checked])).toEqual([
      ['favoriteWeapon', 'A Favorita', false],
    ])
    expect(getUnitView(annihilator, 'utensilio', false).powers).toEqual([])
    const marked = getUnitView({ ...annihilator, favoriteWeapon: 'katana' }, 'katana', false)
    expect(marked.powers[0].checked).toBe(true)
    expect(marked.category).toBe('Categoria 0')
    expect(marked.breakdown).toBe('I do item, −I (A Favorita)')
    // A categoria não desce de 0: a redução que não tira nada não entra na conta.
    expect(getUnitView({ ...annihilator, favoriteWeapon: 'faca' }, 'faca', false).breakdown).toBeNull()

    const engineer = completeDraft({ class: 'combatant', nex: 5, origin: 'engineer', equipmentChoices: ['utensilio', 'faca'] })
    expect(getUnitView(engineer, 'utensilio', false).powers.map(power => [power.value, power.name])).toEqual([['favoriteEquipment', 'Ferramentas Favoritas']])
    // Marcar aqui tira de onde estava.
    expect(getUnitView({ ...engineer, favoriteEquipment: 'corda' }, 'utensilio', false).powers[0].reason).toBe('Marcar aqui tira de Corda.')
  })
})
