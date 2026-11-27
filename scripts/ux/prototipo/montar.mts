// Monta o protótipo navegável do redesenho (Fase B, passo B4): o template.html com os dados do app
// injetados no lugar de /*DATA*/null, para o protótipo não inventar nada de D&D. Os dados (classes com as
// características até o 5º nível, raças com os traços e as escolhas, antecedentes, perícias, ferramentas, estilos
// de luta, armas e o equipamento inicial do guerreiro) saem do motor, com a redação do próprio app (o resumo de
// arma e de armadura, o nome das ferramentas, a primeira frase de cada característica).
//
// As paletas candidatas (passo B5) entram no lugar de /*PALETTES*/null, vindas de paletas.mts, e a montagem
// para se algum par de cores reprovar no contraste.
//
// Uso (da raiz): node node_modules/tsx/dist/cli.mjs scripts/ux/prototipo/montar.mts
// Saída: .ux/prototipo-grimorio.html (fora do git), a página que é publicada para o dono testar.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CLASSES, CLASS_PRESENTATION, ROLES, FIGHTING_STYLES } from '../../../packages/rules/src/systems/dnd5e/utils/classUtils'
import { RACES, RACE_PRESENTATION, SKILLS, LANGUAGES } from '../../../packages/rules/src/systems/dnd5e/utils/raceUtils'
import { BACKGROUNDS, getToolName, getToolsByCategory } from '../../../packages/rules/src/systems/dnd5e/utils/backgroundUtils'
import { formatWeaponSummary, formatArmorSummary, DAMAGE_TYPE_PT } from '../../../packages/rules/src/systems/dnd5e/utils/weaponFormat'
import * as eq from '../../../packages/rules/src/systems/dnd5e/utils/equipmentUtils'
import progressionFeatures from '../../../packages/rules/src/systems/dnd5e/data/class-progression-features.json'
import { PALETTES, contrastFailures } from './paletas.mts'

// Os dados do motor vêm tipados; aqui só se lê e se resume, então o protótipo trata tudo como registro solto.
type Loose = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
const firstSentence = (text: string) => (text ?? '').split(/(?<=\.)\s/)[0]

const classes = (CLASSES as Loose[]).map(c => {
  const p: Loose = (CLASS_PRESENTATION as Loose)[c.id] ?? {}
  return {
    id: c.id, name: c.name, desc: firstSentence(c.description), hitDie: c.hitDie,
    primary: c.primaryAbility, saves: c.savingThrows, skills: c.skillChoices,
    subclassLevel: c.subclassLevel, caster: Boolean(c.isCaster),
    beginner: Boolean(p.beginnerFriendly), roles: (p.roles ?? []).map((r: string) => (ROLES as Loose)[r]?.label).filter(Boolean),
    styles: c.fightingStyleGrant ? { level: c.fightingStyleGrant.level, ids: c.fightingStyleGrant.styles } : null,
    // O que a classe ganha do 1º ao 5º nível, com a primeira frase do texto do app.
    features: ((progressionFeatures as Loose).classes[c.id] ?? []).filter((f: Loose) => f.level <= 5)
      .map((f: Loose) => ({ level: f.level, name: f.name, summary: firstSentence(f.description) })),
  }
})
const fightingStyles = (FIGHTING_STYLES as Loose[]).map(s => ({ id: s.id, name: s.name, desc: s.description }))
// A escolha da raça: o quanto, o de onde ("any", "any-except-charisma" ou a lista de ferramentas, já com o nome) e o valor.
const raceChoice = (ch: Loose) => ({
  kind: ch.kind, count: ch.count, value: ch.value ?? null,
  from: Array.isArray(ch.from) ? ch.from.map((id: string) => getToolName(id)) : (ch.from ?? null),
})
// As perícias e ferramentas que a raça ou a sub-raça dão prontas (as armas e armaduras ficam de fora do protótipo).
const granted = (part: Loose) => ({
  skills: (part.grantedProficiencies ?? []).filter((p: Loose) => p.type === 'skill').map((p: Loose) => p.value),
  tools: (part.grantedProficiencies ?? []).filter((p: Loose) => p.type === 'tool').map((p: Loose) => getToolName(p.value)),
})
const races = (RACES as Loose[]).map(r => ({
  id: r.id, name: r.name, desc: firstSentence(r.description), size: r.size, speed: r.speed, darkvision: r.darkvision,
  bonuses: r.abilityBonuses, choices: (r.choices ?? []).map(raceChoice), languages: r.grantedLanguages ?? [], ...granted(r),
  beginner: Boolean((RACE_PRESENTATION as Loose)[r.id]?.beginnerFriendly),
  baseOption: r.baseOption ? { name: r.baseOption.name ?? null } : null,
  traits: (r.traits ?? []).map((t: Loose) => ({ name: t.name, summary: firstSentence(t.description) })),
  subraces: (r.subraces ?? []).map((s: Loose) => ({
    id: s.id, name: s.name, bonuses: s.abilityBonuses ?? [], choices: (s.choices ?? []).map(raceChoice), languages: [], ...granted(s),
    traits: (s.traits ?? []).map((t: Loose) => ({ name: t.name, summary: firstSentence(t.description) })),
  })),
}))
// As ferramentas que o antecedente deixa escolher, por categoria (a tabela de equipamento, p. 154-156).
const tools = Object.fromEntries(['artisan', 'musical-instrument', 'gaming-set'].map(category => [category, getToolsByCategory(category).map(t => t.name)]))
const itemName = (id: string) => { try { return eq.getItemName(id) } catch { return id } }
const backgrounds = (BACKGROUNDS as Loose[]).map(b => ({
  id: b.id, name: b.name, desc: firstSentence(b.description), skills: b.skillProficiencies,
  tools: (b.toolProficiencies ?? []).map((t: string) => getToolName(t)),
  choices: (b.choices ?? []).map((ch: Loose) => ({ kind: ch.kind, count: ch.count, from: ch.from })),
  feature: b.feature?.name ?? null,
  featureSummary: firstSentence(b.feature?.description ?? ''),
  itemChoices: (b.equipment?.items ?? []).filter((i: Loose) => i.kind === 'item-choice').map((i: Loose) => ({ label: i.label, options: i.options.map((o: string) => ({ id: o, name: itemName(o) })) })),
}))
const fighter = (CLASSES as Loose[]).find(c => c.id === 'fighter')!
const fighterEquipment = fighter.startingEquipment.choices.map((choice: Loose) => choice.options.map((option: Loose[]) => ({
  label: eq.describeEquipmentOption(option as never),
  details: option.map(item => {
    if (item.kind === 'weapon-filter') return item.picks > 1 ? `${item.picks} armas marciais à escolha` : '1 arma marcial à escolha'
    const weapon = eq.getWeaponById(item.id); if (weapon) return `${weapon.name}: ${formatWeaponSummary(weapon)}`
    const armor = eq.getArmorById(item.id); if (armor) return `${armor.name}: ${formatArmorSummary(armor)}`
    return itemName(item.id)
  }),
  weaponPicks: option.find(item => item.kind === 'weapon-filter')?.picks ?? 0,
  hasShield: option.some(item => item.id === 'shield'),
  // Para a Ajuda calcular a CA e o ataque de cada opção com os atributos da pessoa.
  weaponIds: option.filter(item => item.id && eq.getWeaponById(item.id)).map(item => item.id as string),
  armorId: option.find(item => item.id && item.id !== 'shield' && eq.getArmorById(item.id))?.id ?? null,
})))
// Os números das tabelas de armas e de armaduras do livro (cap. 5), sem conta pronta: a conta depende dos atributos.
const diceText = (d: Loose | null | undefined) => (d ? `${d.dice}d${d.sides}` : null)
const hasProp = (w: Loose, kind: string) => (w.properties ?? []).some((p: Loose) => p.kind === kind)
const weapons = Object.fromEntries(['simple', 'martial'].flatMap(category => eq.getWeaponsForFilter({ category } as never) as Loose[]).map(w => [w.id, {
  name: w.name, dice: diceText(w.damage), type: w.damageType ? (DAMAGE_TYPE_PT as Loose)[w.damageType] : null,
  ranged: w.weaponType === 'ranged', finesse: hasProp(w, 'finesse'),
  versatile: diceText((w.properties ?? []).find((p: Loose) => p.kind === 'versatile')?.alternateDamage),
}]))
const armorIds = [...new Set((fighterEquipment.flat() as Loose[]).map(o => o.armorId).filter(Boolean))] as string[]
const armors = Object.fromEntries(armorIds.map(id => {
  const a: Loose = eq.getArmorById(id)!
  return [id, { name: a.name, base: a.acBase, dex: a.dexModifier, strength: a.strengthRequirement }]
}))
const martial = (eq.getWeaponsForFilter({ category: 'martial' } as never) as Loose[]).map(w => ({
  id: w.id, name: w.name, ranged: w.weaponType === 'ranged', twoHanded: (w.properties ?? []).some((p: Loose) => p.kind === 'two-handed'),
  summary: formatWeaponSummary(w as never),
}))
const data = JSON.stringify({
  skills: Object.fromEntries((SKILLS as Loose[]).map(s => [s.id, s.name])),
  languages: (LANGUAGES as readonly Loose[]).map(l => ({ id: l.id, name: l.name, exotic: Boolean(l.exotic) })),
  classes, fightingStyles, races, backgrounds, fighterEquipment, martial, tools, weapons, armors,
})

const failures = Object.values(PALETTES).flatMap(contrastFailures)
if (failures.length) throw new Error(`contraste reprovado:\n${failures.join('\n')}`)

const template = readFileSync(new URL('./template.html', import.meta.url), 'utf8')
for (const marker of ['/*DATA*/null', '/*PALETTES*/null']) if (!template.includes(marker)) throw new Error(`marcador ${marker} não encontrado no template.html`)
const html = template
  .replace('/*DATA*/null', () => data.replace(/<\/script/gi, '<\\/script'))
  .replace('/*PALETTES*/null', () => JSON.stringify(PALETTES))
const out = fileURLToPath(new URL('../../../.ux/', import.meta.url))
mkdirSync(out, { recursive: true })
writeFileSync(`${out}prototipo-grimorio.html`, html)
console.log(`.ux/prototipo-grimorio.html (${html.length} bytes)`)
