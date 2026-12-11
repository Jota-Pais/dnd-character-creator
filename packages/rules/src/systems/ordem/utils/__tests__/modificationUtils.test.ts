import { describe, it, expect } from 'vitest'
import {
  MODIFICATIONS, getModification, modAppliesTo, isModifiable, getAvailableModifications, canApplyModification, getModificationIssues,
} from '../modificationUtils'
import { getEquipmentById } from '../equipmentUtils'

const pistola = getEquipmentById('pistola')!        // arma de fogo (Cat I)
const faca = getEquipmentById('faca')!               // arma corpo a corpo
const pesada = getEquipmentById('protecao-pesada')!  // proteção pesada
const leve = getEquipmentById('protecao-leve')!      // proteção leve
const kit = getEquipmentById('kit-pericia')!         // acessório

describe('modificationUtils', () => {
  it('todas as modificações têm campos válidos', () => {
    for (const m of MODIFICATIONS) {
      expect(m.id, m.name).toBeTruthy()
      expect(m.effect.length, m.id).toBeGreaterThan(5)
      expect(m.target, m.id).toBeTruthy()
    }
  })

  it('modAppliesTo respeita o tipo de item', () => {
    // mod de fogo só em arma de fogo
    expect(modAppliesTo(getModification('mira-laser')!, pistola)).toBe(true)
    expect(modAppliesTo(getModification('mira-laser')!, faca)).toBe(false)
    // mod corpo a corpo/disparo não em arma de fogo
    expect(modAppliesTo(getModification('cruel')!, faca)).toBe(true)
    expect(modAppliesTo(getModification('cruel')!, pistola)).toBe(false)
    // Tática aplica a qualquer arma
    expect(modAppliesTo(getModification('tatica')!, pistola)).toBe(true)
    expect(modAppliesTo(getModification('tatica')!, faca)).toBe(true)
    // proteção pesada só em pesada; leve só em leve; reforçada em qualquer proteção
    expect(modAppliesTo(getModification('blindada')!, pesada)).toBe(true)
    expect(modAppliesTo(getModification('blindada')!, leve)).toBe(false)
    expect(modAppliesTo(getModification('discreta-protecao')!, leve)).toBe(true)
    expect(modAppliesTo(getModification('reforcada')!, pesada)).toBe(true)
    expect(modAppliesTo(getModification('reforcada')!, leve)).toBe(true)
    // acessório: o Kit de Perícia não dá bônus em perícia, e o Aprimorado e a Função Adicional não
    // valem nele (p. 64; M22 da sexta auditoria); a Discreto e a Instrumental, sim.
    const utensilio = getEquipmentById('utensilio')!
    expect(modAppliesTo(getModification('aprimorado')!, utensilio)).toBe(true)
    expect(modAppliesTo(getModification('funcao-adicional')!, getEquipmentById('vestimenta')!)).toBe(true)
    expect(modAppliesTo(getModification('aprimorado')!, kit)).toBe(false)
    expect(modAppliesTo(getModification('funcao-adicional')!, kit)).toBe(false)
    expect(modAppliesTo(getModification('discreto-acessorio')!, kit)).toBe(true)
    expect(modAppliesTo(getModification('instrumental')!, kit)).toBe(true)
    // O já aplicado no kit (uma ficha de antes) fica, e a etapa Equipamento pede a troca (M19).
    expect(getModificationIssues(kit, ['funcao-adicional', 'aprimorado'])).toEqual([
      { modId: 'funcao-adicional', issue: 'notApplicable' },
      { modId: 'aprimorado', issue: 'notApplicable' },
    ])
    expect(modAppliesTo(getModification('aprimorado')!, faca)).toBe(false)
  })

  it('isModifiable / getAvailableModifications', () => {
    expect(isModifiable(pistola)).toBe(true)
    expect(isModifiable(getEquipmentById('binoculos')!)).toBe(false) // item geral não-modificável
    // uma arma de fogo tem mais mods disponíveis do que uma corpo a corpo (tabela maior)
    expect(getAvailableModifications(pistola).length).toBeGreaterThan(getAvailableModifications(faca).length)
  })

  it('canApplyModification: não repete e respeita conflitos', () => {
    // não repete a mesma modificação
    expect(canApplyModification(pistola, ['mira-laser'], 'mira-laser')).toBe(false)
    // Reforçada × Discreta (proteção) se excluem
    expect(canApplyModification(leve, [], 'discreta-protecao')).toBe(true)
    expect(canApplyModification(leve, ['reforcada'], 'discreta-protecao')).toBe(false)
    expect(canApplyModification(leve, ['discreta-protecao'], 'reforcada')).toBe(false)
    // mod que não se aplica ao item
    expect(canApplyModification(faca, [], 'mira-laser')).toBe(false)
  })

  // M19 da sexta auditoria: "Uma proteção não pode ser reforçada e discreta ao mesmo tempo" (p. 62), e
  // cada modificação vale para um tipo de item (Tabelas 3.5, 3.7 e 3.9).
  it('getModificationIssues aponta a desconhecida, a que não vale para o item e o par que não combina', () => {
    expect(getModificationIssues(leve, ['reforcada'])).toEqual([])
    expect(getModificationIssues(leve, ['reforcada', 'discreta-protecao'])).toEqual([
      { modId: 'reforcada', issue: 'conflict', withId: 'discreta-protecao' },
    ])
    expect(getModificationIssues(faca, ['mira-laser', 'cruel'])).toEqual([{ modId: 'mira-laser', issue: 'notApplicable' }])
    expect(getModificationIssues(pistola, ['turbinada'])).toEqual([{ modId: 'turbinada', issue: 'unknown' }])
    // A repetida não entra: o limite é do getEffectiveModIds.
    expect(getModificationIssues(pistola, ['mira-laser', 'mira-laser'])).toEqual([])
  })
})
