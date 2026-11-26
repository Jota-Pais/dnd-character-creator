// Monta o protótipo navegável do redesenho (Fase B, passo B4): o template.html com os dados do app
// injetados no lugar de /*DATA*/null, para o protótipo não inventar nada de D&D. Os dados (classes, raças,
// antecedentes, perícias, estilos de luta, armas e o equipamento inicial do guerreiro) saem do motor,
// com a redação do próprio app (o resumo de arma e de armadura, o nome das ferramentas).
//
// Uso (da raiz): node node_modules/tsx/dist/cli.mjs scripts/ux/prototipo/montar.mts
// Saída: .ux/prototipo-grimorio.html (fora do git), a página que é publicada para o dono testar.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CLASSES, CLASS_PRESENTATION, ROLES, FIGHTING_STYLES } from '../../../packages/rules/src/systems/dnd5e/utils/classUtils'
import { RACES, RACE_PRESENTATION, SKILLS, LANGUAGES } from '../../../packages/rules/src/systems/dnd5e/utils/raceUtils'
import { BACKGROUNDS, getToolName } from '../../../packages/rules/src/systems/dnd5e/utils/backgroundUtils'
import { formatWeaponSummary, formatArmorSummary } from '../../../packages/rules/src/systems/dnd5e/utils/weaponFormat'
import * as eq from '../../../packages/rules/src/systems/dnd5e/utils/equipmentUtils'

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
  }
})
const fightingStyles = (FIGHTING_STYLES as Loose[]).map(s => ({ id: s.id, name: s.name, desc: s.description }))
const races = (RACES as Loose[]).map(r => ({
  id: r.id, name: r.name, desc: firstSentence(r.description), size: r.size, speed: r.speed, darkvision: r.darkvision,
  bonuses: r.abilityBonuses, choices: (r.choices ?? []).map((ch: Loose) => ({ kind: ch.kind, count: ch.count })),
  beginner: Boolean((RACE_PRESENTATION as Loose)[r.id]?.beginnerFriendly),
  baseOption: r.baseOption ? { name: r.baseOption.name ?? null } : null,
  subraces: (r.subraces ?? []).map((s: Loose) => ({ id: s.id, name: s.name, bonuses: s.abilityBonuses ?? [], choices: (s.choices ?? []).map((ch: Loose) => ({ kind: ch.kind, count: ch.count })) })),
}))
const itemName = (id: string) => { try { return eq.getItemName(id) } catch { return id } }
const backgrounds = (BACKGROUNDS as Loose[]).map(b => ({
  id: b.id, name: b.name, desc: firstSentence(b.description), skills: b.skillProficiencies,
  tools: (b.toolProficiencies ?? []).map((t: string) => getToolName(t)),
  choices: (b.choices ?? []).map((ch: Loose) => ({ kind: ch.kind, count: ch.count, from: ch.from })),
  feature: b.feature?.name ?? null,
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
})))
const martial = (eq.getWeaponsForFilter({ category: 'martial' } as never) as Loose[]).map(w => ({
  id: w.id, name: w.name, ranged: w.weaponType === 'ranged', twoHanded: (w.properties ?? []).some((p: Loose) => p.kind === 'two-handed'),
  summary: formatWeaponSummary(w as never),
}))
const data = JSON.stringify({
  skills: Object.fromEntries((SKILLS as Loose[]).map(s => [s.id, s.name])),
  languages: (LANGUAGES as readonly Loose[]).map(l => ({ id: l.id, name: l.name, exotic: Boolean(l.exotic) })),
  classes, fightingStyles, races, backgrounds, fighterEquipment, martial,
})

const template = readFileSync(new URL('./template.html', import.meta.url), 'utf8')
if (!template.includes('/*DATA*/null')) throw new Error('marcador /*DATA*/null não encontrado no template.html')
const html = template.replace('/*DATA*/null', () => data.replace(/<\/script/gi, '<\\/script'))
const out = fileURLToPath(new URL('../../../.ux/', import.meta.url))
mkdirSync(out, { recursive: true })
writeFileSync(`${out}prototipo-grimorio.html`, html)
console.log(`.ux/prototipo-grimorio.html (${html.length} bytes)`)
