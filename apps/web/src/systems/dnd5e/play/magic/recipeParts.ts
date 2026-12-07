import type { RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import type { SpellGuide } from '@rpg/rules/systems/dnd5e/utils/spellGuide'

/** Uma jogada da magia: o nome curto à vista ("Ataque", "Dano por feixe") e a entrada do guia. */
export type RecipeRoll = { short: string; entry: RollGuideEntry }

/** As jogadas da magia, na ordem do guia (`spellGuideRolls`): o ataque, o dano, a cura, os PV temporários e o PV máximo. */
export function recipeRolls(guide: SpellGuide): RecipeRoll[] {
  const damage = guide.instances ? `Dano por ${guide.instances.noun}` : 'Dano'
  return [
    ...(guide.attack ? [{ short: 'Ataque', entry: guide.attack }] : []),
    ...guide.damage.map(entry => ({ short: damage, entry })),
    ...(guide.heal ? [{ short: 'Cura', entry: guide.heal }] : []),
    ...(guide.tempHp ? [{ short: 'PV temporários', entry: guide.tempHp }] : []),
    ...(guide.maxHpIncrease ? [{ short: 'PV máximo', entry: guide.maxHpIncrease }] : []),
  ]
}

/** O que se lê antes de rolar: os feixes, o TR do alvo com a CD (e o condicional dele), os alvos e o ganho do nível maior. */
export function recipeFacts(guide: SpellGuide): string[] {
  return [
    guide.instances && guide.instances.count > 1 ? `${guide.instances.text}, cada um com a sua jogada.` : null,
    guide.save?.text ?? null,
    guide.save?.note ?? null,
    guide.targets?.text ?? null,
    guide.upcastGain ?? null,
  ].filter((f): f is string => f !== null)
}
