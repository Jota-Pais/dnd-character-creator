import { describe, it, expect } from 'vitest'
import { EMPTY_DRAFT, type CharacterDraft, type ClassEntry } from '@rpg/rules/systems/dnd5e/types/character'
import { getCreatorStepPending } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import type { SpellGroup } from '../spellGroups'
import { getSpellsStepView, isGroupPending } from '../useSpellsStepView'

const draftOf = (patch: Partial<CharacterDraft> = {}): CharacterDraft => ({ ...structuredClone(EMPTY_DRAFT), ...patch })
const classChoices = (patch: Partial<CharacterDraft['classChoices']> = {}) => ({ ...structuredClone(EMPTY_DRAFT.classChoices), ...patch })
const entry = (classId: string, patch: Partial<ClassEntry> = {}): ClassEntry => ({
  classId, level: 1, classChoices: classChoices(), spellChoices: { cantrips: [], spells: [] }, asiChoices: [], hpRolls: [], ...patch,
})
const scores = (patch: Partial<CharacterDraft['abilityScores']> = {}) => ({ STR: 10, DEX: 14, CON: 13, INT: 15, WIS: 12, CHA: 8, ...patch })

const view = (draft: CharacterDraft, help = false) => getSpellsStepView(draft, help)
function group(draft: CharacterDraft, key: string, help = false): SpellGroup {
  const found = view(draft, help).sources.flatMap(source => source.groups).find(item => item.key === key)
  if (!found) throw new Error(`sem o grupo ${key}`)
  return found
}
const state = (item: SpellGroup) => [item.counter.chosen, item.counter.total, isGroupPending(item)]
/** O motivo de cada marcada que não vale. */
const reasons = (item: SpellGroup) => item.options.filter(option => option.checked && option.reason).map(option => [option.name, option.reason])

/** O mago alto elfo de 1º nível: os truques e o grimório da classe, e o truque da raça. */
const wizard = (patch: Partial<CharacterDraft> = {}) =>
  draftOf({ class: 'wizard', race: 'elf', subrace: 'high-elf', abilityScores: scores(), ...patch })
/** O clérigo de 1º nível com Sabedoria 16: prepara 4 (+3 + 1). */
const cleric = (patch: Partial<CharacterDraft> = {}) => draftOf({ class: 'cleric', abilityScores: scores({ WIS: 16 }), ...patch })
/** O ladino de 3º nível, Trapaceiro Arcano: mãos mágicas de graça, e as magias de encantamento ou ilusão. */
const trickster = (spells: string[] = [], cantrips: string[] = []) => draftOf({
  class: 'rogue', level: 3, abilityScores: scores(),
  classChoices: classChoices({ subclass: 'arcane-trickster' }),
  spellChoices: { cantrips, spells },
})
/** O guerreiro humano variante com o Iniciado em Magia: as magias vêm só do talento. */
const initiate = (selections: CharacterDraft['featSelections'][string] = {}) => draftOf({
  class: 'fighter', race: 'human', subrace: 'variant-human', abilityScores: scores(),
  raceChoices: { feat: 'iniciado-em-magia' },
  featSelections: { 'iniciado-em-magia': selections },
})

describe('as fontes de magia, cada uma numa seção', () => {
  it('a classe e a raça, na ordem da ficha', () => {
    const result = view(wizard())
    expect(result.sources.map(source => [source.key, source.title])).toEqual([['class:wizard', 'Mago'], ['race', 'Alto Elfo (raça)']])
    expect(result.sources.map(source => source.groups.map(item => item.key))).toEqual([
      ['class:wizard:cantrips', 'class:wizard:spells'],
      ['race:cantrip'],
    ])
    expect(result.sources[0].facts).toEqual([{ label: 'Conjura com', value: 'Inteligência' }])
    expect(result.sources[1].facts).toEqual([{ label: 'Conjura com', value: 'Inteligência' }])
    expect(result.noClass).toBe(false)
    expect(result.firstPending).toBe('class:wizard:cantrips')
  })

  it('os espaços de magia: os da classe por nível, e os de Pacto, que voltam no descanso curto', () => {
    expect(view(wizard()).slots).toEqual([{ label: '1º nível', value: '2 espaços' }])
    expect(view(draftOf({ class: 'warlock', abilityScores: scores() })).slots).toEqual([
      { label: 'Pacto', value: '1 espaço de 1º nível, que volta no descanso curto ou longo' },
    ])
  })

  it('sem a classe, a etapa diz isso e mostra as outras fontes', () => {
    const result = view(draftOf({ race: 'elf', subrace: 'high-elf' }))
    expect(result.noClass).toBe(true)
    expect(result.sources.map(source => source.key)).toEqual(['race'])
  })

  it('as listas vêm na ordem do livro: o nível e o nome', () => {
    const spells = group(wizard({ level: 3 }), 'class:wizard:spells')
    const levels = spells.options.map(option => option.line?.match(/^(\d)º/)?.[1])
    expect(levels).toEqual([...levels].sort())
    expect(spells.options.some(option => option.line?.startsWith('2º nível'))).toBe(true)
    const druid = group(cleric({ classChoices: classChoices({ subclass: 'nature-domain' }) }), 'class:cleric:subclass-cantrip')
    expect(druid.options.map(option => option.name)).toEqual([...druid.options.map(option => option.name)].sort((a, b) => a.localeCompare(b, 'pt-BR')))
  })
})

describe('o estado de cada grupo é o que o motor cobra', () => {
  it('os truques e o grimório do mago', () => {
    expect(state(group(wizard(), 'class:wizard:cantrips'))).toEqual([0, 3, true])
    expect(state(group(wizard(), 'class:wizard:spells'))).toEqual([0, 6, true])
    const full = wizard({ spellChoices: { cantrips: ['light', 'fire-bolt', 'ray-of-frost', 'mage-hand'], spells: [] } })
    expect(state(group(full, 'class:wizard:cantrips'))).toEqual([4, 3, true])
    expect(group(full, 'class:wizard:cantrips').limitReason).toBe('O máximo é 3: desmarque 1 antes de marcar outro.')
  })

  it('as preparadas pedem o número do livro, com a conta, e travam acima dele (decisão de 2026-12-10)', () => {
    const prepared = (spells: string[]) => group(cleric({ spellChoices: { cantrips: [], spells } }), 'class:cleric:spells')
    expect(state(prepared([]))).toEqual([0, 4, true])
    expect(state(prepared(['bless']))).toEqual([1, 4, true])
    expect(prepared(['bless']).limit).toBe(4)
    expect(state(prepared(['bless', 'cure-wounds', 'detect-magic', 'healing-word']))).toEqual([4, 4, false])
    expect(state(prepared(['bless', 'cure-wounds', 'detect-magic', 'healing-word', 'guiding-bolt']))).toEqual([5, 4, true])
    expect(prepared([]).description).toBe(
      'Você prepara 4 magias de 1º nível: modificador de Sabedoria (+3) + nível de clérigo (1) = 4. A lista muda quando você termina um descanso longo.',
    )
    // O paladino prepara a metade do nível, para baixo (p. 110); abaixo de 1, o mínimo é 1.
    const paladin = group(draftOf({ class: 'paladin', level: 2, abilityScores: scores({ CHA: 8 }) }), 'class:paladin:spells')
    expect(state(paladin)).toEqual([0, 1, true])
    expect(paladin.description).toBe(
      'Você prepara 1 magia de 1º nível: modificador de Carisma (-1) + metade do nível de paladino, para baixo (1) = 0; o mínimo é 1. A lista muda quando você termina um descanso longo.',
    )
  })

  it('o truque da raça e o da subclasse fora da lista: marcados, com o motivo, e a seção pede a troca', () => {
    const race = group(wizard({ raceChoices: { cantrip: 'sacred-flame' } }), 'race:cantrip')
    expect(state(race)).toEqual([1, 1, true])
    expect(race.needsChange).toBe(true)
    expect(reasons(race)).toEqual([['Chama Sagrada', 'Não é truque de mago: escolha um da lista.']])
    expect(group(wizard({ raceChoices: { cantrip: 'prestidigitation' } }), 'race:cantrip').needsChange).toBe(false)
    const nature = (cantrip: string) => group(
      cleric({ classChoices: classChoices({ subclass: 'nature-domain', subclassExtras: { cantrip } }) }),
      'class:cleric:subclass-cantrip',
    )
    expect(nature('fire-bolt').needsChange).toBe(true)
    expect(reasons(nature('fire-bolt'))).toEqual([['Raio de Fogo', 'Não é truque de druida: escolha um da lista.']])
    expect(nature('druidcraft').needsChange).toBe(false)
  })

  it('o truque dado pela característica conta na coluna e fica fora da lista', () => {
    const cantrips = group(trickster(), 'class:rogue:cantrips')
    expect(state(cantrips)).toEqual([1, 3, true])
    expect(cantrips.limit).toBe(2)
    expect(cantrips.options.some(option => option.value === 'mage-hand')).toBe(false)
    expect(cantrips.description).toBe('Você conhece 3 truques, contando Mãos Mágicas.')
    expect(view(trickster()).sources[0].facts).toContainEqual({ label: 'Já conhece', value: 'Mãos Mágicas' })
  })

  it('a restrição de escola bloqueia a segunda de fora e pede a troca da que passou', () => {
    const one = group(trickster(['charm-person', 'magic-missile']), 'class:rogue:spells')
    expect(one.description).toContain('Todas de encantamento ou ilusão, menos 1, que pode ser de qualquer escola.')
    expect(one.options.find(option => option.value === 'shield')).toMatchObject({
      disabled: true, reason: 'Fora de encantamento e ilusão: a de outra escola já foi escolhida.',
    })
    expect(one.options.find(option => option.value === 'sleep')?.disabled).toBeUndefined()

    const two = group(trickster(['charm-person', 'magic-missile', 'shield']), 'class:rogue:spells')
    expect(two.needsChange).toBe(true)
    expect(isGroupPending(two)).toBe(true)
    expect(reasons(two)).toEqual([
      ['Escudo Arcano', 'Fora de encantamento e ilusão: só 1 pode ser de outra escola. Troque por uma de encantamento ou ilusão.'],
      ['Mísseis Mágicos', 'Fora de encantamento e ilusão: só 1 pode ser de outra escola. Troque por uma de encantamento ou ilusão.'],
    ])
  })

  it('os Segredos Mágicos ocupam vaga das conhecidas e aparecem como texto', () => {
    const bard = draftOf({
      class: 'bard', level: 10, abilityScores: scores(),
      classChoices: classChoices({ subclass: 'college-of-valor', progressionChoices: { 'bard-magical-secrets-10': ['fireball', 'counterspell'] } }),
    })
    const spells = group(bard, 'class:bard:spells')
    expect(state(spells)).toEqual([2, 14, true])
    expect(spells.limit).toBe(12)
    expect(spells.description).toBe('Você conhece 14 magias, contando 2 de Segredos Mágicos, do 1º ao 5º nível.')
    expect(view(bard).sources[0].classNotes).toEqual([
      'Segredos Mágicos (contam nas conhecidas): Bola de Fogo (3º) e Contramágica (3º). Vêm da etapa Classe.',
    ])
  })

  it('o truque do Domínio da Natureza, dentro da seção do clérigo, gravado nas escolhas da subclasse', () => {
    const draft = cleric({ classChoices: classChoices({ subclass: 'nature-domain' }) })
    const cantrip = group(draft, 'class:cleric:subclass-cantrip')
    expect([cantrip.title, cantrip.meta, cantrip.kind]).toEqual(['Truque de druida', 'Domínio da Natureza', 'radio'])
    expect(cantrip.description).toBe('Um truque de druida, à sua escolha, que você conjura com Sabedoria.')
    expect(state(cantrip)).toEqual([0, 1, true])
    expect(cantrip.patch(['guidance'])).toEqual({ to: 'subclass', primary: true, classId: 'cleric', extras: { cantrip: 'guidance' } })
    // O texto livre do criador antigo: marcado, com o motivo, e a troca por um da lista.
    const legacy = group(cleric({ classChoices: classChoices({ subclass: 'nature-domain', subclassExtras: { cantrip: 'Druidismo' } }) }), 'class:cleric:subclass-cantrip')
    expect(legacy.options[0]).toMatchObject({ name: 'Druidismo', checked: true, spellId: null, reason: 'Não é uma magia do livro: escolha uma da lista.' })
  })

  it('a classe adicional grava nas escolhas dela', () => {
    const draft = draftOf({
      class: 'fighter', level: 2, abilityScores: scores(),
      additionalClasses: [entry('wizard')],
    })
    expect(group(draft, 'class:wizard:cantrips').patch(['light'])).toEqual({ to: 'class', primary: false, classId: 'wizard', choices: { cantrips: ['light'] } })
  })
})

describe('as magias do talento', () => {
  it('a classe primeiro; escolhida, os truques e a magia, com o atributo dela', () => {
    expect(view(initiate()).sources.map(source => [source.key, source.title, source.groups.map(item => item.key)])).toEqual([
      ['feat:iniciado-em-magia', 'Iniciado em Magia (talento)', ['feat:iniciado-em-magia:class']],
    ])
    const chosen = view(initiate({ spellClass: 'wizard' })).sources[0]
    expect(chosen.facts).toEqual([{ label: 'Conjura com', value: 'Inteligência (Mago)' }])
    expect(chosen.groups.map(item => [item.key, item.counter.total])).toEqual([
      ['feat:iniciado-em-magia:class', 1],
      ['feat:iniciado-em-magia:cantrips', 2],
      ['feat:iniciado-em-magia:spells', 1],
    ])
    expect(chosen.groups[2].description).toBe('Da lista de Mago. Você a conjura no menor nível possível, uma vez por descanso longo (PHB p. 170).')
  })

  it('trocar a classe com magias escolhidas pergunta antes e apaga as escolhas', () => {
    const classGroup = group(initiate({ spellClass: 'wizard', cantrips: ['light'], spells: ['sleep'] }), 'feat:iniciado-em-magia:class')
    expect(classGroup.ask?.('cleric')).toEqual({
      title: 'Trocar Mago por Clérigo?',
      text: 'A troca apaga o que dependia da escolha anterior: o truque escolhido e a magia de 1º nível escolhida.',
      confirmLabel: 'Trocar por Clérigo',
      cancelLabel: 'Manter Mago',
    })
    expect(classGroup.patch(['cleric'])).toEqual({ to: 'feat', featId: 'iniciado-em-magia', selections: { spellClass: 'cleric', cantrips: [], spells: [] } })
    expect(group(initiate({ spellClass: 'wizard' }), 'feat:iniciado-em-magia:class').ask?.('cleric')).toBeNull()
  })
})

describe('as magias da raça que vêm prontas ficam em texto', () => {
  /** O bruxo tiferino: a Taumaturgia no 1º nível; a Repreensão Infernal no 3º e a Escuridão no 5º (PHB p. 43). */
  const tiefling = (level: number) => draftOf({ class: 'warlock', race: 'tiefling', level, abilityScores: scores({ CHA: 15 }) })
  const raceOf = (draft: CharacterDraft) => view(draft).sources.find(source => source.key === 'race')

  it('só as liberadas no nível da ficha, com a origem, o jeito de usar e o atributo', () => {
    expect(raceOf(tiefling(1))).toMatchObject({
      title: 'Tiefling (raça)',
      facts: [
        { label: 'Conjura com', value: 'Carisma' },
        { label: 'Já conhece', value: ['Taumaturgia (Tiefling): truque, à vontade'] },
      ],
      groups: [],
    })
    expect(raceOf(tiefling(5))?.facts[1].value).toEqual([
      'Taumaturgia (Tiefling): truque, à vontade',
      'Repreensão Infernal (Tiefling): 1 uso por descanso longo, como magia de 2º nível',
      'Escuridão (Tiefling): 1 uso por descanso longo',
    ])
  })

  it('o drow e o gnomo da floresta, cada um com o atributo dele, sem escolha a mais', () => {
    const drow = view(wizard({ subrace: 'drow', level: 3 }))
    expect(drow.sources.map(source => source.title)).toEqual(['Mago', 'Elfo Negro, Drow (raça)'])
    expect(drow.sources[1].facts).toEqual([
      { label: 'Conjura com', value: 'Carisma' },
      { label: 'Já conhece', value: ['Globos de Luz (Elfo Negro, Drow): truque, à vontade', 'Fogo das Fadas (Elfo Negro, Drow): 1 uso por descanso longo'] },
    ])
    const gnome = raceOf(wizard({ race: 'gnome', subrace: 'forest-gnome' }))
    expect(gnome?.facts).toEqual([
      { label: 'Conjura com', value: 'Inteligência' },
      { label: 'Já conhece', value: ['Ilusão Menor (Gnomo da Floresta): truque, à vontade'] },
    ])
    expect(gnome?.groups).toEqual([])
  })

  it('a raça sem magia não abre seção', () => {
    expect(raceOf(cleric({ race: 'dwarf', subrace: 'hill-dwarf' }))).toBeUndefined()
  })
})

describe('a magia repetida avisa sem pender', () => {
  it('o aviso na primeira seção que a tem, e a nota em cada opção marcada', () => {
    const draft = wizard({
      spellChoices: { cantrips: ['fire-bolt', 'light', 'mage-hand'], spells: [] },
      raceChoices: { cantrip: 'fire-bolt' },
    })
    const result = view(draft)
    expect(result.sources.map(source => source.warnings.map(warning => warning.title))).toEqual([['Magia repetida.'], []])
    expect(group(draft, 'class:wizard:cantrips').options.find(option => option.value === 'fire-bolt')?.reason).toBe('Também em Alto Elfo (raça).')
    expect(group(draft, 'race:cantrip').options.find(option => option.value === 'fire-bolt')?.reason).toBe('Também em Mago.')
    expect(isGroupPending(group(draft, 'class:wizard:cantrips'))).toBe(false)
  })
})

describe('a Ajuda', () => {
  it('desligada, nada de sugestão', () => {
    const result = view(wizard())
    expect(result.help).toBeNull()
    expect(result.sources.flatMap(source => source.groups).every(item => item.help === null && item.options.every(option => !option.suggested))).toBe(true)
  })

  it('ligada, a Construção Rápida da classe em destaque, com a página', () => {
    const cantrips = group(wizard(), 'class:wizard:cantrips', true)
    // As mãos mágicas seguem o inglês (CLAUDE.md, pt-BR × inglês): o livro sugere os três truques do 1º nível.
    expect(cantrips.help).toBe('Para um Mago de 1º nível, o livro sugere Luz, Mãos Mágicas e Raio de Gelo (PHB p. 95).')
    expect(cantrips.options.slice(0, 3).map(option => [option.name, option.badge])).toEqual([
      ['Luz', 'Sugestão do livro'], ['Mãos Mágicas', 'Sugestão do livro'], ['Raio de Gelo', 'Sugestão do livro'],
    ])
    // No 4º nível, o mago conhece um truque a mais, que a sugestão do 1º nível não cobre.
    expect(group(wizard({ level: 4 }), 'class:wizard:cantrips', true).help).toBe(
      'Para um Mago de 1º nível, o livro sugere Luz, Mãos Mágicas e Raio de Gelo (PHB p. 95). O outro é escolha sua.',
    )
    expect(group(wizard(), 'class:wizard:spells', true).help).toBe(
      'Para um Mago de 1º nível, o livro sugere Armadura Arcana, Enfeitiçar Pessoa, Mãos Flamejantes, Mísseis Mágicos, Queda Suave e Sono (PHB p. 95).',
    )
    expect(view(wizard(), true).help).toContain('Em destaque, o que a Construção Rápida da classe sugere.')
  })

  it('onde o livro não sugere, ela diz isso', () => {
    expect(group(cleric(), 'class:cleric:spells', true).help).toBe('A Construção Rápida do Clérigo (PHB p. 64) não sugere magias: a escolha é sua.')
    expect(group(cleric(), 'class:cleric:cantrips', true).help).toBe('A Construção Rápida do Clérigo (PHB p. 64) não sugere truques: a escolha é sua.')
    expect(group(wizard(), 'race:cantrip', true).help).toBe('O livro não sugere um truque aqui: a escolha é sua.')
    expect(view(cleric(), true).help).not.toContain('Em destaque')
  })
})

describe('o que a etapa marca como pendente é o que o motor cobra', () => {
  const drafts: [string, CharacterDraft][] = [
    ['mago vazio', wizard()],
    ['mago completo', wizard({ spellChoices: { cantrips: ['light', 'fire-bolt', 'ray-of-frost'], spells: ['sleep', 'shield', 'magic-missile', 'mage-armor', 'burning-hands', 'feather-fall'] }, raceChoices: { cantrip: 'prestidigitation' } })],
    ['mago completo sem o truque da raça', wizard({ spellChoices: { cantrips: ['light', 'fire-bolt', 'ray-of-frost'], spells: ['sleep', 'shield', 'magic-missile', 'mage-armor', 'burning-hands', 'feather-fall'] } })],
    ['mago com truque a mais', wizard({ spellChoices: { cantrips: ['light', 'fire-bolt', 'ray-of-frost', 'mage-hand'], spells: ['sleep', 'shield', 'magic-missile', 'mage-armor', 'burning-hands', 'feather-fall'] }, raceChoices: { cantrip: 'light' } })],
    ['clérigo sem preparar', cleric({ spellChoices: { cantrips: ['guidance', 'light', 'sacred-flame'], spells: [] } })],
    ['clérigo com uma preparada', cleric({ spellChoices: { cantrips: ['guidance', 'light', 'sacred-flame'], spells: ['bless'] } })],
    ['clérigo com as preparadas do livro', cleric({ spellChoices: { cantrips: ['guidance', 'light', 'sacred-flame'], spells: ['bless', 'cure-wounds', 'detect-magic', 'healing-word'] } })],
    ['mago com o truque da raça fora da lista', wizard({ spellChoices: { cantrips: ['light', 'fire-bolt', 'ray-of-frost'], spells: ['sleep', 'shield', 'magic-missile', 'mage-armor', 'burning-hands', 'feather-fall'] }, raceChoices: { cantrip: 'sacred-flame' } })],
    ['clérigo acima do máximo', cleric({ spellChoices: { cantrips: ['guidance', 'light', 'sacred-flame'], spells: ['bless', 'cure-wounds', 'detect-magic', 'healing-word', 'guiding-bolt'] } })],
    ['clérigo da natureza sem o truque', cleric({ classChoices: classChoices({ subclass: 'nature-domain' }), spellChoices: { cantrips: ['guidance', 'light', 'sacred-flame'], spells: ['bless'] } })],
    ['clérigo da natureza completo', cleric({ classChoices: classChoices({ subclass: 'nature-domain', subclassExtras: { cantrip: 'druidcraft' } }), spellChoices: { cantrips: ['guidance', 'light', 'sacred-flame'], spells: ['bless', 'cure-wounds', 'detect-magic', 'healing-word'] } })],
    ['clérigo da natureza com o truque fora da lista', cleric({ classChoices: classChoices({ subclass: 'nature-domain', subclassExtras: { cantrip: 'fire-bolt' } }), spellChoices: { cantrips: ['guidance', 'light', 'sacred-flame'], spells: ['bless', 'cure-wounds', 'detect-magic', 'healing-word'] } })],
    ['trapaceiro completo', trickster(['charm-person', 'sleep', 'magic-missile'], ['fire-bolt', 'light'])],
    ['trapaceiro fora da escola', trickster(['charm-person', 'magic-missile', 'shield'], ['fire-bolt', 'light'])],
    ['trapaceiro com truque a mais', trickster(['charm-person', 'sleep', 'disguise-self'], ['fire-bolt', 'light', 'ray-of-frost'])],
    ['iniciado sem classe', initiate()],
    ['iniciado incompleto', initiate({ spellClass: 'wizard', cantrips: ['light'] })],
    ['iniciado completo', initiate({ spellClass: 'wizard', cantrips: ['light', 'fire-bolt'], spells: ['sleep'] })],
    ['bardo de 10º com Segredos', draftOf({
      class: 'bard', level: 10, abilityScores: scores(),
      classChoices: classChoices({ subclass: 'college-of-valor', progressionChoices: { 'bard-magical-secrets-10': ['fireball', 'counterspell'] } }),
      spellChoices: { cantrips: ['light', 'mage-hand', 'vicious-mockery', 'dancing-lights'], spells: ['sleep', 'charm-person', 'healing-word', 'thunderwave', 'detect-magic', 'feather-fall', 'disguise-self', 'cure-wounds', 'bane', 'heroism', 'faerie-fire', 'longstrider'] },
    })],
    ['bruxo', draftOf({ class: 'warlock', abilityScores: scores(), spellChoices: { cantrips: ['eldritch-blast', 'chill-touch'], spells: ['witch-bolt', 'charm-person'] } })],
    ['bruxo tiferino de 5º', draftOf({ class: 'warlock', race: 'tiefling', level: 5, abilityScores: scores(), spellChoices: { cantrips: ['eldritch-blast', 'chill-touch', 'mage-hand'], spells: ['witch-bolt', 'charm-person', 'hex', 'armor-of-agathys', 'misty-step', 'hold-person'] } })],
    ['multiclasse guerreiro e mago', draftOf({ class: 'fighter', level: 2, abilityScores: scores(), additionalClasses: [entry('wizard')] })],
  ]

  it.each(drafts)('%s', (_name, draft) => {
    expect(view(draft).firstPending !== null).toBe(getCreatorStepPending(draft, 'spells').length > 0)
  })
})
