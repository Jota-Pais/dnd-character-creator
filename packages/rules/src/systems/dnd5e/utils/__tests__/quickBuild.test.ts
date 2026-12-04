import { describe, it, expect } from 'vitest'
import { QUICK_BUILDS, getQuickBuild, getQuickBuildOptions } from '../quickBuild'
import { CLASSES } from '../classUtils'
import { BACKGROUNDS } from '../backgroundUtils'
import { ABILITY_LABELS } from '../abilityScoreUtils'
import { getCantripsKnownCount, getSpellsKnownCount, getWizardSpellbookSize } from '../spellUtils'
import spellsData from '../../data/spells.json'
import quickBuildRaw from '../../data/quick-build.json?raw'
import type { AbilityScore } from '../../types/race'
import type { Spell } from '../../types/spell'

/**
 * A digitalização em `docs/regras-construcao-rapida.md`: a tabela "Por classe" e o texto de cada
 * classe, citado do livro. Os dados e a digitalização não podem divergir.
 */
const DOC = import.meta.glob<string>('../../../../../../../docs/regras-construcao-rapida.md', {
  query: '?raw', import: 'default', eager: true,
})
const docText = Object.values(DOC)[0] ?? ''
const section = (title: string) => docText.split(`## ${title}`)[1]?.split('\n## ')[0] ?? ''

const SPELLS = spellsData as Spell[]
const ABILITY_BY_NAME = Object.fromEntries(
  (Object.entries(ABILITY_LABELS) as [AbilityScore, { long: string }][]).map(([id, label]) => [label.long, id]),
) as Record<string, AbilityScore>
const ABILITY_PATTERN = new RegExp(Object.keys(ABILITY_BY_NAME).join('|'), 'g')

/** Os atributos citados na célula, na ordem, sem o que está entre parênteses (a explicação). */
const abilitiesIn = (cell: string): AbilityScore[] =>
  (cell.replace(/\([^)]*\)/g, '').match(ABILITY_PATTERN) ?? []).map(name => ABILITY_BY_NAME[name])

/** As magias da célula pelo nome do livro; "—" é nenhuma, e o mago traz "grimório:" antes. */
function spellsIn(cell: string): string[] {
  if (cell.startsWith('—')) return []
  return cell.replace(/^grimório:\s*/, '').split(/,\s*/).map(name => {
    const spell = SPELLS.find(s => s.name.toLowerCase() === name.toLowerCase())
    if (!spell) throw new Error(`Magia da tabela sem par em spells.json: ${name}`)
    return spell.id
  })
}

type DocRow = {
  classId: string; page: number; bookLines: [number, number]
  highest: AbilityScore[]; second: AbilityScore[]; background: string; cantrips: string[]; spells: string[]
}

function docTable(): DocRow[] {
  return section('Por classe')
    .split(/\r?\n/)
    .filter(line => line.startsWith('| ') && !line.startsWith('| Classe') && !line.startsWith('|---'))
    .map(line => {
      const [name, page, lines, highest, second, background, cantrips, spells] = line.split('|').slice(1, -1).map(c => c.trim())
      const classId = CLASSES.find(c => c.name === name)?.id
      const backgroundId = BACKGROUNDS.find(b => b.name.toLowerCase() === background.toLowerCase())?.id
      if (!classId || !backgroundId) throw new Error(`Linha da tabela sem par nos dados: ${line}`)
      const [from, to] = lines.split('-').map(Number)
      return {
        classId, page: Number(page), bookLines: [from, to],
        highest: abilitiesIn(highest), second: abilitiesIn(second),
        background: backgroundId, cantrips: spellsIn(cantrips), spells: spellsIn(spells),
      }
    })
}

/** O texto de cada classe, citado do livro: `- **Bárbaro (p. 47).** "Primeiro, …"`. */
function docQuotes(): Map<string, { page: number; text: string }> {
  const quotes = new Map<string, { page: number; text: string }>()
  for (const line of section('Texto de cada classe').split(/\r?\n/)) {
    const match = /^- \*\*(.+?) \(p\. (\d+)\)\.\*\* "(.+)"$/.exec(line.trim())
    const classId = match && CLASSES.find(c => c.name === match[1])?.id
    if (match && classId) quotes.set(classId, { page: Number(match[2]), text: match[3] })
  }
  return quotes
}

describe('Construção Rápida (PHB p. 11 e cap. 3)', () => {
  it('uma por classe do livro, na ordem do livro', () => {
    expect(QUICK_BUILDS.map(q => q.classId)).toEqual(CLASSES.map(c => c.id))
  })

  it('a mesma página, as mesmas linhas, os mesmos atributos, antecedente e magias da tabela do documento', () => {
    const table = docTable()
    expect(table).toHaveLength(12)
    expect(QUICK_BUILDS.map(q => ({
      classId: q.classId, page: q.page, bookLines: q.bookLines,
      highest: q.highest.map(o => o.ability), second: q.second.map(o => o.ability),
      background: q.background, cantrips: q.cantrips, spells: q.spells,
    }))).toEqual(table)
  })

  it('cada condição e a nota são as palavras do livro, no texto citado de cada classe', () => {
    const quotes = docQuotes()
    expect(quotes.size).toBe(12)
    for (const q of QUICK_BUILDS) {
      const quote = quotes.get(q.classId)
      expect(quote?.page, q.classId).toBe(q.page)
      const text = quote?.text.toLowerCase() ?? ''
      for (const option of [...q.highest, ...q.second]) {
        if (option.when) expect(text, `${q.classId}: ${option.when}`).toContain(option.when.toLowerCase())
      }
      if (q.note) expect(text, q.classId).toContain(q.note.toLowerCase())
    }
  })

  it('a opção ligada a uma subclasse aponta para uma subclasse da classe, citada na condição', () => {
    const tied = QUICK_BUILDS.flatMap(q => [...q.highest, ...q.second].filter(o => o.subclass).map(o => ({ q, o })))
    expect(tied.map(({ q, o }) => `${q.classId}:${o.subclass}`)).toEqual(['fighter:eldritch-knight', 'wizard:enchantment'])
    for (const { q, o } of tied) {
      const subclass = CLASSES.find(c => c.id === q.classId)?.subclasses.find(s => s.id === o.subclass)
      expect(subclass, o.subclass).toBeDefined()
      expect(o.when).toContain(subclass!.name)
    }
  })

  it('as magias são da lista da classe, no nível certo, nas quantidades do 1º nível', () => {
    for (const q of QUICK_BUILDS) {
      for (const id of q.cantrips) {
        const spell = SPELLS.find(s => s.id === id)
        expect(spell?.level, id).toBe(0)
        expect(spell?.classes, id).toContain(q.classId)
      }
      for (const id of q.spells) {
        const spell = SPELLS.find(s => s.id === id)
        expect(spell?.level, id).toBe(1)
        expect(spell?.classes, id).toContain(q.classId)
      }
    }
    const counts = Object.fromEntries(QUICK_BUILDS.filter(q => q.spells.length > 0).map(q => [q.classId, [q.cantrips.length, q.spells.length]]))
    expect(counts).toEqual({
      bard: [getCantripsKnownCount('bard', 1), getSpellsKnownCount('bard', 1)],
      warlock: [getCantripsKnownCount('warlock', 1), getSpellsKnownCount('warlock', 1)],
      sorcerer: [getCantripsKnownCount('sorcerer', 1), getSpellsKnownCount('sorcerer', 1)],
      // O mago conhece 3 truques no 1º nível, e o livro sugere 2: o terceiro fica com o jogador.
      wizard: [getCantripsKnownCount('wizard', 1) - 1, getWizardSpellbookSize(1)],
    })
  })

  it('o antecedente existe', () => {
    for (const q of QUICK_BUILDS) expect(BACKGROUNDS.some(b => b.id === q.background), q.background).toBe(true)
  })

  // "se unir a Escola de Encantamento" no extrato; a crase é correção de ortografia (CLAUDE.md).
  it('a forma sem crase do extrato não volta aos dados', () => {
    expect(quickBuildRaw).not.toContain('unir a Escola')
    expect(quickBuildRaw).toContain('unir à Escola')
  })
})

describe('getQuickBuildOptions', () => {
  const fighter = getQuickBuild('fighter')!
  const wizard = getQuickBuild('wizard')!
  const rogue = getQuickBuild('rogue')!
  const abilities = (options: { ability: AbilityScore }[]) => options.map(o => o.ability)

  it('sem a subclasse escolhida, valem todas as opções, cada uma com a condição', () => {
    expect(abilities(getQuickBuildOptions(fighter, 'highest', null))).toEqual(['STR', 'DEX'])
    expect(abilities(getQuickBuildOptions(fighter, 'second', null))).toEqual(['CON', 'INT'])
    expect(abilities(getQuickBuildOptions(wizard, 'second', null))).toEqual(['CON', 'DEX', 'CHA'])
  })

  it('com a subclasse que o livro cita, a opção dela é a sugestão', () => {
    expect(abilities(getQuickBuildOptions(fighter, 'second', 'eldritch-knight'))).toEqual(['INT'])
    expect(abilities(getQuickBuildOptions(wizard, 'second', 'enchantment'))).toEqual(['CHA'])
  })

  it('com outra subclasse, sai a opção que é de uma subclasse', () => {
    expect(abilities(getQuickBuildOptions(fighter, 'second', 'champion'))).toEqual(['CON'])
    expect(abilities(getQuickBuildOptions(wizard, 'second', 'evocation'))).toEqual(['CON', 'DEX'])
    expect(abilities(getQuickBuildOptions(fighter, 'highest', 'champion'))).toEqual(['STR', 'DEX'])
  })

  // A Inteligência do ladino vale também para quem quer se sobressair em Investigação: não é só do
  // Trapaceiro Arcano, e fica com as duas condições.
  it('a opção que não depende só da subclasse continua com qualquer subclasse', () => {
    expect(abilities(getQuickBuildOptions(rogue, 'second', 'arcane-trickster'))).toEqual(['INT', 'CHA'])
    expect(abilities(getQuickBuildOptions(rogue, 'second', 'thief'))).toEqual(['INT', 'CHA'])
  })
})
