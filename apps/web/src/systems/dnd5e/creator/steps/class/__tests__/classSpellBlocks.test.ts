import { describe, it, expect } from 'vitest'
import { EMPTY_DRAFT, type CharacterDraft, type ClassChoiceSelections } from '@rpg/rules/systems/dnd5e/types/character'
import { SPELLS, getSpell } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { isBlockPending, type ClassChoiceBlock } from '../classChoiceBlocks'
import { getClassStepView } from '../useClassStepView'

const choices = (patch: Partial<ClassChoiceSelections> = {}): ClassChoiceSelections => ({ ...structuredClone(EMPTY_DRAFT.classChoices), ...patch })

/** Uma ficha só com a classe, o nível e as escolhas da classe. */
function draftOf(classId: string, level: number, classChoices: Partial<ClassChoiceSelections> = {}): CharacterDraft {
  return { ...structuredClone(EMPTY_DRAFT), class: classId, level, classChoices: choices(classChoices) }
}

const blocksOf = (draft: CharacterDraft) => getClassStepView(draft, false).choices.blocks
const blockOf = (draft: CharacterDraft, key: string): ClassChoiceBlock => {
  const block = blocksOf(draft).find(item => item.key === key)
  if (!block) throw new Error(`sem a escolha ${key}`)
  return block
}
const option = (block: ClassChoiceBlock, value: string) => block.options.find(item => item.value === value)
const levelOf = (spellId: string) => getSpell(spellId)!.level

describe('os Segredos Mágicos do bardo', () => {
  it('a lista longa, com a busca: as magias de até o nível que o bardo conjura, com o nível, a escola e as classes', () => {
    const block = blockOf(draftOf('bard', 10), 'slot:bard-magical-secrets-10')
    expect(block).toMatchObject({
      picker: 'spells',
      kind: 'checkbox',
      title: 'Segredos Mágicos',
      level: 10,
      counter: { chosen: 0, total: 2 },
      needsChange: false,
      limitReason: 'Já são 2: desmarque uma para trocar.',
      description:
        'Magia de qualquer classe de até 5º nível (o que você conjura pela tabela do Bardo), ou um truque. Ocupa uma vaga das suas ' +
        'Magias Conhecidas, ou dos Truques Conhecidos se for truque, e a etapa Magias pede uma a menos (p. 54).',
    })
    expect(isBlockPending(block)).toBe(true)
    expect(block.options).toHaveLength(SPELLS.filter(spell => spell.level <= 5).length)
    expect(block.options.every(item => levelOf(item.value) <= 5)).toBe(true)
    expect(option(block, 'fireball')).toMatchObject({ name: 'Bola de Fogo', line: '3º nível · evocação · Feiticeiro e Mago', checked: false })
    expect(option(block, 'light')?.line).toBe('Truque · evocação · Bardo, Clérigo, Feiticeiro e Mago')
    expect(option(block, 'disintegrate')).toBeUndefined()
    // A de caixa marca e desmarca.
    expect(block.patch('fireball')).toEqual({ progressionChoices: { 'bard-magical-secrets-10': ['fireball'] } })
  })

  it('a magia acima do nível que se conjura (a ficha antiga) fica à vista, marcada, e pede a troca', () => {
    const block = blockOf(draftOf('bard', 10, { progressionChoices: { 'bard-magical-secrets-10': ['disintegrate', 'fireball'] } }), 'slot:bard-magical-secrets-10')
    expect(option(block, 'disintegrate')).toMatchObject({ checked: true, disabled: false, reason: 'Você conjura até o 5º nível: troque por outra.' })
    expect(option(block, 'wish')).toBeUndefined()
    expect(block).toMatchObject({ counter: { chosen: 2, total: 2 }, needsChange: true, summary: 'Bola de Fogo, Desintegrar' })
    expect(isBlockPending(block)).toBe(true)
    // Desmarcar a que não vale abre a vaga para a troca.
    expect(block.patch('disintegrate')).toEqual({ progressionChoices: { 'bard-magical-secrets-10': ['fireball'] } })
  })

  it('a mesma magia nos Adicionais do Conhecimento: a livre se bloqueia, a marcada avisa sem pedir troca', () => {
    const lore = draftOf('bard', 10, { subclass: 'college-of-lore', progressionChoices: { 'lore-magical-secrets-6': ['fireball', 'counterspell'] } })
    const additional = blockOf(lore, 'slot:lore-magical-secrets-6')
    expect(additional).toMatchObject({ picker: 'spells', level: 6, title: 'Segredos Mágicos Adicionais', needsChange: false })
    expect(additional.description).toBe(
      'Magia de qualquer classe de até 5º nível (o que você conjura pela tabela do Bardo), ou um truque. Não conta no número de ' +
        'magias conhecidas: vem por cima das escolhidas na etapa Magias (p. 55).',
    )
    expect(option(blockOf(lore, 'slot:bard-magical-secrets-10'), 'fireball')).toMatchObject({
      checked: false,
      disabled: true,
      reason: 'Já escolhida no 6º nível.',
    })

    const twice: CharacterDraft = {
      ...lore,
      classChoices: { ...lore.classChoices, progressionChoices: { ...lore.classChoices.progressionChoices, 'bard-magical-secrets-10': ['fireball'] } },
    }
    const secrets = blockOf(twice, 'slot:bard-magical-secrets-10')
    expect(option(secrets, 'fireball')).toMatchObject({ checked: true, reason: 'Também escolhida no 6º nível.' })
    expect(secrets.needsChange).toBe(false)
  })

  it('com os Truques Conhecidos cheios de Segredos, o truque livre se bloqueia; passados deles, os marcados pedem a troca', () => {
    // O bardo 18 conhece 4 truques (p. 52), e os quatro já são Segredos.
    const full = draftOf('bard', 18, {
      progressionChoices: { 'bard-magical-secrets-10': ['fire-bolt', 'sacred-flame'], 'bard-magical-secrets-14': ['guidance', 'shocking-grasp'] },
    })
    const last = blockOf(full, 'slot:bard-magical-secrets-18')
    expect(option(last, 'light')).toMatchObject({
      disabled: true,
      reason: 'A coluna Truques Conhecidos tem 4, e todos já são Segredos Mágicos: escolha magia de 1º nível ou mais.',
    })
    expect(option(last, 'wish')).toMatchObject({ disabled: false, reason: undefined })
    expect(blocksOf(full).some(block => block.needsChange)).toBe(false)

    const over: CharacterDraft = {
      ...full,
      classChoices: { ...full.classChoices, progressionChoices: { ...full.classChoices.progressionChoices, 'bard-magical-secrets-18': ['eldritch-blast', 'wish'] } },
    }
    const tooMany = 'São 5 truques em Segredos Mágicos, e a coluna Truques Conhecidos tem 4: troque um por magia de 1º nível ou mais.'
    for (const key of ['slot:bard-magical-secrets-10', 'slot:bard-magical-secrets-14', 'slot:bard-magical-secrets-18']) {
      expect(blockOf(over, key).needsChange).toBe(true)
    }
    const overLast = blockOf(over, 'slot:bard-magical-secrets-18')
    expect(option(overLast, 'eldritch-blast')).toMatchObject({ checked: true, reason: tooMany })
    // A magia de 1º nível ou mais não entra na conta dos truques.
    expect(option(overLast, 'wish')).toMatchObject({ checked: true, reason: undefined })
  })
})

describe('os truques do Livro das Sombras', () => {
  it('só com o Pacto do Tomo, e só truques, com a dica do slot', () => {
    expect(blocksOf(draftOf('warlock', 3, { subclass: 'the-fiend' })).some(block => block.picker === 'spells')).toBe(false)

    const tome = draftOf('warlock', 3, { subclass: 'the-fiend', progressionChoices: { 'warlock-pact-boon-3': ['pact-of-the-tome'] } })
    const block = blockOf(tome, 'slot:warlock-pact-tome-cantrips-3')
    expect(block).toMatchObject({ picker: 'spells', kind: 'checkbox', counter: { chosen: 0, total: 3 }, title: 'Truques do Livro das Sombras' })
    expect(block.description).toMatch(/^Pacto do Tomo \(p\. 59\): três truques da lista de qualquer classe/)
    expect(block.options).toHaveLength(SPELLS.filter(spell => spell.level === 0).length)
    expect(block.options.every(item => levelOf(item.value) === 0)).toBe(true)
  })

  it('a magia que não é truque (a ficha antiga) pede a troca', () => {
    const tome = draftOf('warlock', 3, {
      subclass: 'the-fiend',
      progressionChoices: { 'warlock-pact-boon-3': ['pact-of-the-tome'], 'warlock-pact-tome-cantrips-3': ['light', 'fireball'] },
    })
    const block = blockOf(tome, 'slot:warlock-pact-tome-cantrips-3')
    expect(option(block, 'fireball')).toMatchObject({ checked: true, reason: 'Aqui só entram truques: troque por um.' })
    expect(block.needsChange).toBe(true)
  })
})
