import { describe, it, expect, beforeEach } from 'vitest'
import { EMPTY_DRAFT, type CharacterDraft, type RaceChoiceSelections } from '@rpg/rules/systems/dnd5e/types/character'
import { RACES, getRace, getSubrace } from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { BEGINNER_RACES } from '../../../../presentation/beginner'
import { useCharacterStore } from '../../../../stores/characterStore'
import { describeChoicesElsewhere, describeSubraceNote, getRaceFocus, getRaceGains } from '../raceGains'
import { describeRaceChange, describeSubraceChange, getRaceCatalog, getRaceChoiceLosses, getRaceStepView, getSubraceChoice } from '../useRaceStepView'

/** Uma ficha com a raça, a sub-raça e o que o teste passa. */
function draftOf(race: string | null, subrace: string | null = null, patch: Partial<CharacterDraft> = {}): CharacterDraft {
  return { ...structuredClone(EMPTY_DRAFT), race, subrace, ...patch }
}

const fighter = (patch: Partial<CharacterDraft> = {}) => draftOf(null, null, { class: 'fighter', ...patch })
const race = (id: string) => getRace(id)!
const subrace = (raceId: string, id: string) => getSubrace(race(raceId), id)!
/** O "Você ganha" como rótulo → valor. */
const gains = (raceId: string, subraceId: string | null = null) =>
  Object.fromEntries(getRaceGains(race(raceId), subraceId ? subrace(raceId, subraceId) : null).map(gain => [gain.label, gain.value]))

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
})

describe('a lista das raças', () => {
  it('sem a Ajuda: a ordem do livro, com a primeira frase de cada raça, sem destaque', () => {
    const catalog = getRaceCatalog(draftOf(null), false)
    expect(catalog.help).toBeNull()
    expect(catalog.items.map(item => item.id)).toEqual(RACES.map(item => item.id))
    expect(catalog.items.some(item => item.suggested || item.badge || item.fit)).toBe(false)
    expect(catalog.items[0].line).toBe('Povo robusto e resistente, conhecido por sua habilidade em combate e em trabalhar pedra e metal.')
  })

  it('com a Ajuda e sem a classe: as mais simples para começar vêm primeiro, com o selo', () => {
    const catalog = getRaceCatalog(draftOf(null), true)
    expect(catalog.help).toBe('As raças destacadas são as mais simples para começar. Escolha a classe antes, e a Ajuda mostra as que combinam com ela.')
    const first = catalog.items.slice(0, BEGINNER_RACES.size)
    expect(first.map(item => item.id)).toEqual(RACES.map(item => item.id).filter(id => BEGINNER_RACES.has(id)))
    expect(first.every(item => item.suggested && item.badge === 'Boa para começar' && item.fit === null)).toBe(true)
    expect(catalog.items.slice(BEGINNER_RACES.size).some(item => item.suggested || item.badge)).toBe(false)
  })

  it('com a Ajuda e a classe: na ordem do que somam, com a conta e o selo nas que mais aumentam o maior atributo', () => {
    const catalog = getRaceCatalog(fighter(), true)
    expect(catalog.help).toBe(
      'Em destaque, as raças que mais aumentam Força ou Destreza, o atributo que o livro põe em primeiro para Guerreiro (PHB p. 84). Embaixo de cada raça, o que ela soma nos atributos de Guerreiro.',
    )
    expect(catalog.items.map(item => item.name)).toEqual(['Anão', 'Halfling', 'Meio-Orc', 'Elfo', 'Draconato', 'Humano', 'Meio-Elfo', 'Gnomo', 'Tiefling'])
    const strong = catalog.items.filter(item => item.suggested)
    expect(strong.map(item => item.name)).toEqual(['Anão', 'Halfling', 'Meio-Orc', 'Elfo', 'Draconato'])
    expect(strong.every(item => item.badge === 'Combina com Guerreiro')).toBe(true)
    const fit = (name: string) => catalog.items.find(item => item.name === name)?.fit
    expect(fit('Anão')).toBe('+2 em Força e +2 em Constituição, como Anão da Montanha.')
    expect(fit('Meio-Elfo')).toBe('+1 em Força e +1 em Constituição, os dois à sua escolha.')
    expect(fit('Tiefling')).toBe('Não aumenta Força, Destreza nem Constituição.')
    expect(catalog.items.find(item => item.name === 'Humano')?.badge).toBeNull()
  })

  it('a subclasse escolhida só muda a conta quando o nível a alcança', () => {
    const knight = (level: number) => fighter({ level, classChoices: { ...structuredClone(EMPTY_DRAFT.classChoices), subclass: 'eldritch-knight' } })
    const fitOf = (draft: CharacterDraft) => getRaceCatalog(draft, true).items.find(item => item.id === 'elf')?.fit
    expect(fitOf(knight(1))).toBe('+2 em Destreza.')
    expect(fitOf(knight(3))).toBe('+2 em Destreza e +1 em Inteligência, como Alto Elfo.')
  })
})

describe('o que a raça dá', () => {
  it('o anão: os atributos, o deslocamento, a visão no escuro, os idiomas, a ferramenta à escolha e as armas', () => {
    expect(gains('dwarf')).toEqual({
      Atributos: 'Constituição +2',
      Deslocamento: '7,5 m',
      'Visão no escuro': '18 m',
      Idiomas: 'Comum e Anão',
      Ferramentas: '1 à sua escolha: Ferramentas de Ferreiro, Suprimentos de Cervejeiro ou Ferramentas de Pedreiro',
      Proficiências: 'machado de batalha, machadinha, martelo leve e martelo de guerra',
    })
    // A sub-raça soma o dela: a Força e as armaduras do anão da montanha.
    expect(gains('dwarf', 'mountain-dwarf')).toMatchObject({
      Atributos: 'Constituição +2 e Força +2',
      Proficiências: 'armaduras leves, armaduras médias, machado de batalha, machadinha, martelo leve e martelo de guerra',
    })
  })

  it('o humano padrão, o variante, o meio-elfo e o halfling', () => {
    expect(gains('human')).toMatchObject({ Atributos: '+1 em todos', Idiomas: 'Comum, mais 1 à sua escolha' })
    expect(gains('human')).not.toHaveProperty('Perícias')
    expect(gains('human', 'variant-human')).toMatchObject({
      Atributos: '+1 em 2 à sua escolha',
      Idiomas: 'Comum, mais 1 à sua escolha',
      Perícias: '1 à sua escolha',
    })
    expect(gains('half-elf')).toMatchObject({
      Atributos: 'Carisma +2; +1 em 2 à sua escolha, menos Carisma',
      Idiomas: 'Comum e Élfico, mais 1 à sua escolha',
      Perícias: '2 à sua escolha',
    })
    expect(gains('elf')).toMatchObject({ Perícias: 'Percepção', Deslocamento: '9 m' })
    expect(gains('halfling')).toMatchObject({ 'Visão no escuro': 'não tem', Tamanho: 'Pequeno' })
    expect(gains('dwarf')).not.toHaveProperty('Tamanho')
  })

  it('os traços com o texto inteiro, sem os que o "Você ganha" já diz', () => {
    const dwarf = getRaceFocus(race('dwarf'), null)
    expect(dwarf.name).toBe('Anão')
    expect(dwarf.lead).toBe(race('dwarf').description)
    expect(dwarf.traits.map(trait => trait.name)).toEqual(['Deslocamento', 'Resiliência Anã', 'Especialização em Rochas'])
    expect(dwarf.traits[1].text).toBe(race('dwarf').traits[1].description)

    // O variante: só o talento sobra, porque o atributo, a perícia e o idioma estão no "Você ganha".
    expect(getRaceFocus(race('human'), subrace('human', 'variant-human')).traits.map(trait => trait.name)).toEqual(['Talento'])
  })

  it('onde ficam as escolhas que a raça abre, pela etapa dona de cada uma', () => {
    expect(getRaceFocus(race('dwarf'), null).choicesNote).toBe('Na etapa Perícias e idiomas, você escolhe a ferramenta.')
    expect(getRaceFocus(race('human'), subrace('human', 'variant-human')).choicesNote).toBe(
      'Na etapa Atributos, você escolhe os atributos do bônus e o talento. Na etapa Perícias e idiomas, a perícia e o idioma.',
    )
    expect(getRaceFocus(race('elf'), subrace('elf', 'high-elf')).choicesNote).toBe('Na etapa Perícias e idiomas, você escolhe o idioma. Na etapa Magias, o truque.')
    expect(describeChoicesElsewhere([{ kind: 'skill', count: 2, from: 'any' }])).toBe('Na etapa Perícias e idiomas, você escolhe as perícias.')
    expect(getRaceFocus(race('half-orc'), null).choicesNote).toBeNull()
  })

  it('a linha da sub-raça: os números e os traços; no draconato, o dano e a área do sopro', () => {
    expect(describeSubraceNote(subrace('dwarf', 'hill-dwarf'))).toBe('Sabedoria +1 · Tenacidade Anã')
    expect(describeSubraceNote(subrace('dwarf', 'mountain-dwarf'))).toBe('Força +2')
    expect(describeSubraceNote(subrace('human', 'variant-human'))).toBe('+1 em 2 à sua escolha · Perícia, Talento e Idiomas')
    expect(describeSubraceNote(subrace('dragonborn', 'red-dragonborn'))).toBe('Dano de fogo · Cone de 4,5 m. Teste de resistência de Destreza.')
    expect(describeSubraceNote(subrace('dragonborn', 'blue-dragonborn'))).toBe('Dano elétrico · Linha de 1,5 m por 9 m. Teste de resistência de Destreza.')
  })
})

describe('a sub-raça', () => {
  it('sem sub-raça na raça, nada; no humano, a variação com o Padrão marcado', () => {
    expect(getSubraceChoice(race('half-orc'), null, null)).toBeNull()

    const human = getSubraceChoice(race('human'), null, null)!
    expect(human).toMatchObject({ title: 'Variação', noun: 'a variação', counter: { chosen: 1, total: 1 }, help: null })
    expect(human.options.map(option => [option.value, option.name, option.checked])).toEqual([
      ['human', 'Humano (Padrão)', true],
      ['variant-human', 'Humano (Variante)', false],
    ])
    expect(getSubraceChoice(race('human'), subrace('human', 'variant-human'), null)!.options.map(option => option.checked)).toEqual([false, true])
  })

  it('no anão, a sub-raça a escolher; com a Ajuda, a que mais soma em destaque, com a conta', () => {
    const plain = getSubraceChoice(race('dwarf'), null, null)!
    expect(plain).toMatchObject({ title: 'Sub-raça', noun: 'a sub-raça', counter: { chosen: 0, total: 1 } })
    expect(plain.options.every(option => !option.suggested && !option.fit)).toBe(true)

    const helped = getRaceStepView(draftOf('dwarf', null, { class: 'fighter' }), true).subrace!
    expect(helped.help).toBe('Em destaque, a que mais soma nos atributos que o livro sugere para Guerreiro (PHB p. 84).')
    expect(helped.options.map(option => [option.name, option.fit, option.badge])).toEqual([
      ['Anão da Colina', '+2 em Constituição.', null],
      ['Anão da Montanha', '+2 em Força e +2 em Constituição.', 'Combina com Guerreiro'],
    ])
  })

  it('quando todas somam o mesmo, nenhuma em destaque: a faixa diz para escolher pelos traços', () => {
    const dragonborn = getRaceStepView(draftOf('dragonborn', null, { class: 'fighter' }), true).subrace!
    expect(dragonborn.help).toBe('As opções somam o mesmo nos atributos que o livro sugere para Guerreiro (PHB p. 84): escolha pelos traços.')
    expect(dragonborn.options.some(option => option.suggested)).toBe(false)
    expect(dragonborn.options[0].fit).toBe('+2 em Força.')
  })
})

describe('o que trocar de raça apaga', () => {
  const selections = (patch: RaceChoiceSelections): RaceChoiceSelections => patch

  it('as escolhas que a raça abriu nas outras etapas, com o escolhido, até o que ela deixa escolher', () => {
    const halfElf = draftOf('half-elf', null, {
      raceChoices: selections({ abilityBonuses: ['STR', 'CON'], skills: ['athletics', 'perception', 'stealth'], languages: ['dwarvish'] }),
    })
    expect(getRaceChoiceLosses(halfElf)).toEqual(['o bônus de +1 (Força e Constituição)', 'as perícias (Atletismo e Percepção)', 'o idioma (Anão)'])

    const highElf = draftOf('elf', 'high-elf', { raceChoices: selections({ cantrip: 'light', languages: ['dwarvish'] }) })
    expect(getRaceChoiceLosses(highElf)).toEqual(['o truque (Luz)', 'o idioma (Anão)'])

    const variant = draftOf('human', 'variant-human', { raceChoices: selections({ feat: 'alerta', skills: ['arcana'] }) })
    expect(getRaceChoiceLosses(variant)).toEqual(['a perícia (Arcanismo)', 'o talento (Alerta)'])

    expect(getRaceChoiceLosses(draftOf('dwarf', null, { raceChoices: selections({ tools: ['smiths-tools'] }) }))).toEqual(['a ferramenta (Ferramentas de Ferreiro)'])
    expect(getRaceChoiceLosses(draftOf('dwarf'))).toEqual([])
    expect(getRaceChoiceLosses(draftOf(null))).toEqual([])
  })

  it('é o que a store apaga: trocar de raça ou de sub-raça zera as escolhas da raça', () => {
    const highElf = draftOf('elf', 'high-elf', { raceChoices: selections({ cantrip: 'light', languages: ['dwarvish'] }) })
    useCharacterStore.setState({ draft: structuredClone(highElf) })
    useCharacterStore.getState().setSubrace('wood-elf')
    const bySubrace = useCharacterStore.getState().draft
    expect([bySubrace.race, bySubrace.subrace, bySubrace.raceChoices]).toEqual(['elf', 'wood-elf', {}])

    useCharacterStore.setState({ draft: structuredClone(highElf) })
    useCharacterStore.getState().setRace('dwarf')
    const byRace = useCharacterStore.getState().draft
    expect([byRace.race, byRace.subrace, byRace.raceChoices]).toEqual(['dwarf', null, {}])
    expect(getRaceChoiceLosses(byRace)).toEqual([])
  })

  it('as perguntas antes da troca', () => {
    expect(describeRaceChange('Meio-Elfo', 'Anão', ['as perícias (Atletismo e Percepção)', 'o idioma (Anão)'])).toEqual({
      title: 'Trocar Meio-Elfo por Anão?',
      text: 'Trocar de raça apaga as escolhas que ela abriu nas outras etapas: as perícias (Atletismo e Percepção) e o idioma (Anão).',
      confirmLabel: 'Trocar por Anão',
      cancelLabel: 'Manter Meio-Elfo',
    })
    expect(describeSubraceChange('a sub-raça', 'Alto Elfo', 'Elfo da Floresta', ['o truque (Luz)'])).toEqual({
      title: 'Trocar Alto Elfo por Elfo da Floresta?',
      text: 'Trocar a sub-raça apaga as escolhas da raça nas outras etapas: o truque (Luz).',
      confirmLabel: 'Trocar por Elfo da Floresta',
      cancelLabel: 'Manter Alto Elfo',
    })
    expect(describeSubraceChange('a sub-raça', null, 'Anão da Colina', ['a ferramenta (Ferramentas de Ferreiro)'])).toEqual({
      title: 'Escolher Anão da Colina?',
      text: 'Escolher a sub-raça apaga as escolhas da raça nas outras etapas: a ferramenta (Ferramentas de Ferreiro).',
      confirmLabel: 'Escolher Anão da Colina',
      cancelLabel: 'Manter as escolhas',
    })
  })
})

describe('a escolha de outra etapa que a raça passou a repetir', () => {
  it('avisa com a frase pronta; sem a raça, ou sem a repetição, nada', () => {
    const skilled = { classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['athletics', 'perception'] } }
    expect(getRaceStepView(fighter({ race: 'elf', ...skilled }), false).caused).toEqual([
      'Percepção, que a raça também dá, já está entre as escolhas da classe Guerreiro — troque lá por outra perícia',
    ])
    expect(getRaceStepView(fighter({ race: 'dwarf', ...skilled }), false).caused).toEqual([])
    expect(getRaceStepView(fighter(skilled), false).caused).toEqual([])
  })
})
