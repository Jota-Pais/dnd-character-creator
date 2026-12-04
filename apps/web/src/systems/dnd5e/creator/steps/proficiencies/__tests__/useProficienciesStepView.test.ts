import { describe, it, expect } from 'vitest'
import { EMPTY_DRAFT, type CharacterDraft, type ClassEntry } from '@rpg/rules/systems/dnd5e/types/character'
import type { ProficiencyGroup } from '../proficiencyGroups'
import { getProficienciesStepView, isGroupPending } from '../useProficienciesStepView'

const draftOf = (patch: Partial<CharacterDraft> = {}): CharacterDraft => ({ ...structuredClone(EMPTY_DRAFT), ...patch })
const classChoices = (patch: Partial<CharacterDraft['classChoices']> = {}) => ({ ...structuredClone(EMPTY_DRAFT.classChoices), ...patch })
const entry = (classId: string, patch: Partial<ClassEntry> = {}): ClassEntry => ({
  classId, level: 1, classChoices: classChoices(), spellChoices: { cantrips: [], spells: [] }, asiChoices: [], hpRolls: [], ...patch,
})
const scores = { STR: 15, DEX: 14, CON: 13, INT: 8, WIS: 12, CHA: 10 }

const view = (draft: CharacterDraft, help = false) => getProficienciesStepView(draft, help)
function group(draft: CharacterDraft, key: string, help = false): ProficiencyGroup {
  const found = view(draft, help).groups.find(item => item.key === key)
  if (!found) throw new Error(`sem o grupo ${key}`)
  return found
}
const names = (item: ProficiencyGroup) => item.options.map(option => option.name)
const marked = (item: ProficiencyGroup) => item.options.filter(option => option.reason).map(option => [option.name, option.reason])

/** O guerreiro meio-orc soldado: a Intimidação vem da raça e do antecedente, e o Atletismo, do antecedente. */
const fighter = (patch: Partial<CharacterDraft> = {}) => draftOf({ class: 'fighter', race: 'half-orc', background: 'soldier', ...patch })

describe('a etapa Perícias e idiomas, sem a classe ou o antecedente', () => {
  it('só diz o que falta e leva até lá', () => {
    expect(view(draftOf({ race: 'human' }))).toEqual({
      missing: { step: 'class', title: 'Falta escolher a classe e o antecedente.', button: 'Ir para Classe' },
      help: null, had: [], groups: [], firstPending: null,
    })
    expect(view(draftOf({ class: 'fighter' })).missing).toEqual({
      step: 'background', title: 'Falta escolher o antecedente.', button: 'Ir para Antecedente',
    })
    expect(view(draftOf({ background: 'soldier' })).missing).toEqual({
      step: 'class', title: 'Falta escolher a classe.', button: 'Ir para Classe',
    })
  })
})

describe('o que vem pronto e o que se escolhe', () => {
  it('o "Você já tem" junta o fixo de cada fonte, por tipo', () => {
    expect(view(fighter()).had).toEqual([
      { label: 'Perícias', value: 'Intimidação (Meio-Orc); Atletismo e Intimidação (Soldado)' },
      { label: 'Ferramentas', value: 'Veículos Terrestres (Soldado)' },
      { label: 'Idiomas', value: 'Comum e Orc (Meio-Orc)' },
    ])
    // A sub-raça vai depois de uma vírgula: o nome não leva parênteses dentro de parênteses.
    const human = view(draftOf({ class: 'fighter', race: 'human', subrace: 'variant-human', background: 'sage' }))
    expect(human.had.find(row => row.label === 'Idiomas')?.value).toBe('Comum (Humano, Variante)')
  })

  it('as escolhas na ordem da ficha, cada uma de quem dá', () => {
    const fighterView = view(fighter())
    expect(fighterView.groups.map(item => [item.key, item.title])).toEqual([
      ['class:fighter:skills', 'Perícias da classe (Guerreiro)'],
      ['background:tools', 'Ferramenta do antecedente (Soldado)'],
      ['background:substitute-skill', 'Perícia no lugar da repetida (opcional)'],
    ])
    expect(fighterView.firstPending).toBe('class:fighter:skills')

    const cleric = view(draftOf({
      class: 'cleric', race: 'human', subrace: 'variant-human', background: 'sage',
      raceChoices: { abilityBonuses: ['WIS', 'CON'], feat: 'perito' },
      classChoices: classChoices({ subclass: 'knowledge-domain' }),
    }))
    expect(cleric.groups.map(item => item.title)).toEqual([
      'Perícias da classe (Clérigo)',
      'Perícias da subclasse (Domínio do Conhecimento)',
      'Idiomas da subclasse (Domínio do Conhecimento)',
      'Perícia da raça (Humano, Variante)',
      'Idioma da raça (Humano, Variante)',
      'Perícias ou ferramentas do talento Perito',
      'Idiomas do antecedente (Sábio)',
    ])
  })

  it('o que outra fonte já dá some da lista, com quem dá', () => {
    const skills = group(fighter(), 'class:fighter:skills')
    expect(names(skills)).toEqual(['Acrobacia', 'Adestrar Animais', 'História', 'Intuição', 'Percepção', 'Sobrevivência'])
    expect(skills.hidden).toBe('Intimidação não aparece: já vem da raça Meio-Orc. Atletismo não aparece: já vem do antecedente Soldado.')
    expect(skills.description).toBe('Escolha 2 entre as perícias da classe.')
    expect(skills.kind).toBe('checkbox')
    expect(skills.limitReason).toBe('Já são 2: desmarque uma para trocar.')
  })

  it('o idioma que a própria raça dá também some', () => {
    const elf = draftOf({ class: 'wizard', race: 'elf', subrace: 'high-elf', background: 'acolyte', raceChoices: { languages: ['dwarvish'] } })
    const race = group(elf, 'race:language')
    expect(names(race)).not.toContain('Comum')
    expect(names(race)).not.toContain('Élfico')
    expect(names(race)).toContain('Anão')
    expect(race.hidden).toBe('Comum e Élfico não aparecem: já vêm da raça Alto Elfo.')
    expect(race.note).toBe('Os exóticos pedem a permissão do Mestre (PHB p. 125).')
    expect(race.kind).toBe('radio')
    // O idioma que a raça escolheu sai da lista do antecedente.
    const background = group(elf, 'background:languages')
    expect(names(background)).not.toContain('Anão')
    expect(background.hidden).toBe('Comum, Élfico e Anão não aparecem: já vêm da raça Alto Elfo.')
    expect(background.limitReason).toBe('Já são 2: desmarque um para trocar.')
  })

  it('as perícias vêm pelo nome; as ferramentas, por tipo; os idiomas exóticos, depois dos padrões', () => {
    const bard = draftOf({ class: 'bard', race: 'dwarf', subrace: 'hill-dwarf', background: 'hermit' })
    const skills = names(group(bard, 'class:bard:skills'))
    expect(skills).toEqual([...skills].sort((a, b) => a.localeCompare(b, 'pt-BR')))
    expect(names(group(bard, 'class:bard:tools')).slice(0, 3)).toEqual(['Alaúde', 'Flauta', 'Flauta de Pã'])
    const languages = group(bard, 'background:languages').options
    const firstExotic = languages.findIndex(option => option.meta === 'exótico')
    expect(languages.slice(0, firstExotic).every(option => option.meta === null)).toBe(true)
    expect(languages.slice(firstExotic).every(option => option.meta === 'exótico')).toBe(true)
  })
})

describe('a marcada que não vale', () => {
  it('fica marcada, com o motivo, e a seção pede a troca', () => {
    const monk = draftOf({ class: 'monk', race: 'dwarf', subrace: 'hill-dwarf', background: 'hermit', classChoices: classChoices({ tools: ['herbalism-kit'] }) })
    const tools = group(monk, 'class:monk:tools')
    expect(tools.kind).toBe('radio')
    expect(tools.description).toBe('Escolha 1 ferramenta de artesão ou instrumento musical.')
    expect(marked(tools)).toEqual([['Kit de Herbalismo', 'Kit de Herbalismo não é ferramenta de artesão ou instrumento musical — troque']])
    expect(tools.needsChange).toBe(true)
    expect(isGroupPending(tools)).toBe(true)
    const withSkills = { ...monk, classChoices: { ...monk.classChoices, skills: ['acrobatics', 'stealth'] } }
    expect(view(withSkills).firstPending).toBe('class:monk:tools')
  })

  it('marcadas a mais na de 1 (a raça trocada, que dá menos): para no limite, sem trocar', () => {
    const human = draftOf({
      class: 'fighter', race: 'human', subrace: 'variant-human', background: 'sage',
      raceChoices: { abilityBonuses: ['STR', 'CON'], skills: ['athletics', 'perception'] },
    })
    const skills = group(human, 'race:skill')
    expect(skills).toMatchObject({ kind: 'checkbox', swaps: false, counter: { chosen: 2, total: 1 } })
    expect(skills.limitReason).toBe('Só cabe uma: desmarque para trocar.')
    expect(isGroupPending(skills)).toBe(true)
    // Com uma só, volta a ser rádio.
    const one = { ...human, raceChoices: { ...human.raceChoices, skills: ['athletics'] } }
    expect(group(one, 'race:skill')).toMatchObject({ kind: 'radio', swaps: true, limitReason: undefined })
  })

  it('a classe que deixou de dar a escolha: só a marcada fica, para desmarcar', () => {
    // A Aptidão do bardo só vem no 3º nível da classe.
    const bard = draftOf({
      class: 'bard', level: 2, race: 'half-orc', background: 'soldier',
      classChoices: classChoices({ skills: ['acrobatics', 'deception', 'history'], expertiseItems: ['acrobatics'] }),
    })
    const expertise = group(bard, 'class:bard:expertise')
    expect(names(expertise)).toEqual(['Acrobacia'])
    expect(expertise).toMatchObject({ counter: { chosen: 1, total: 0 }, hidden: null, limitReason: undefined })
    expect(expertise.description).toBe('Ela só vem no 3º nível da classe: desmarque a marcada.')
  })

  it('a Aptidão sem a proficiência: sem o bônus ao lado nem o destaque', () => {
    const bard = draftOf({
      class: 'bard', level: 3, race: 'elf', subrace: 'high-elf', background: 'acolyte', abilityScores: scores,
      classChoices: classChoices({ skills: ['acrobatics', 'deception', 'history'], subclass: 'college-of-lore', expertiseItems: ['acrobatics', 'persuasion'] }),
    })
    const expertise = group(bard, 'class:bard:expertise', true)
    expect(expertise.title).toBe('Aptidão (Bardo)')
    expect(marked(expertise)).toEqual([['Persuasão', 'Sem proficiência em Persuasão — troque por outra']])
    const persuasion = expertise.options.find(option => option.value === 'persuasion')
    expect(persuasion).toMatchObject({ bonus: null, suggested: false })
  })
})

describe('com a Ajuda', () => {
  it('o bônus de cada perícia, com o atributo final, e em destaque as de bônus mais alto', () => {
    const skills = group(fighter({ abilityScores: scores }), 'class:fighter:skills', true)
    expect(skills.options.map(option => [option.name, option.bonus, option.suggested])).toEqual([
      ['Acrobacia', '+4', true],
      ['Adestrar Animais', '+3', false],
      ['História', '+1', false],
      ['Intuição', '+3', false],
      ['Percepção', '+3', false],
      ['Sobrevivência', '+3', false],
    ])
    expect(view(fighter({ abilityScores: scores }), true).help).toBe(
      'Perícia é aquilo em que você é treinado: no teste dela, você soma o bônus de proficiência (+2). '
        + 'O número ao lado de cada uma é o bônus que ela teria, com o atributo dela. Em destaque, as de bônus mais alto.',
    )
  })

  it('sem os atributos, nada de número: a faixa pede que se distribuam antes', () => {
    const fighterView = view(fighter(), true)
    expect(fighterView.groups[0].options.every(option => option.bonus === null && !option.suggested)).toBe(true)
    expect(fighterView.help).toMatch(/Distribua os atributos antes, e a Ajuda mostra o bônus de cada perícia\.$/)
    expect(view(fighter({ abilityScores: scores })).help).toBeNull()
  })

  it('na Especialização, o bônus dobrado; nos idiomas, quem os fala', () => {
    const rogue = draftOf({
      class: 'rogue', race: 'dwarf', subrace: 'hill-dwarf', background: 'hermit', abilityScores: scores,
      classChoices: classChoices({ skills: ['stealth', 'acrobatics', 'insight', 'investigation'] }),
    })
    const expertise = group(rogue, 'class:rogue:expertise', true)
    // Destreza 14: +2, e a proficiência do 1º nível dobrada, +4.
    expect(expertise.options.find(option => option.value === 'stealth')?.bonus).toBe('+6')
    expect(view(rogue, true).help).toMatch(/Na Especialização, o bônus de proficiência conta duas vezes\. Ao lado de cada idioma, quem o fala\.$/)
    const languages = group(rogue, 'background:languages', true)
    expect(languages.options.find(option => option.value === 'elvish')?.meta).toBe('Elfos')
    expect(group(rogue, 'background:languages').options.find(option => option.value === 'elvish')?.meta).toBeNull()
  })
})

describe('cada escolha grava no campo da fonte dela', () => {
  it('a classe, a subclasse, a raça, o talento e o antecedente', () => {
    expect(group(fighter(), 'class:fighter:skills').patch(['acrobatics'])).toEqual({
      to: 'class', classId: 'fighter', primary: true, choices: { skills: ['acrobatics'] },
    })
    const cleric = draftOf({
      class: 'cleric', race: 'human', subrace: 'variant-human', background: 'sage',
      raceChoices: { abilityBonuses: ['WIS', 'CON'], feat: 'perito' },
      classChoices: classChoices({ subclass: 'knowledge-domain', subclassExtras: { languages: ['elvish', 'dwarvish'] } }),
    })
    // A subclasse guarda as perícias ao lado dos idiomas já escolhidos.
    expect(group(cleric, 'class:cleric:subclass:skills').patch(['arcana', 'nature'])).toEqual({
      to: 'class', classId: 'cleric', primary: true, choices: { subclassExtras: { languages: ['elvish', 'dwarvish'], skills: ['arcana', 'nature'] } },
    })
    expect(group(cleric, 'race:skill').patch(['insight'])).toEqual({ to: 'race', choices: { skills: ['insight'] } })
    // O Perito mistura as duas listas; a ficha as guarda separadas.
    expect(group(cleric, 'feat:perito:skills-tools').patch(['stealth', 'thieves-tools'])).toEqual({
      to: 'feat', featId: 'perito', selections: { skills: ['stealth'], tools: ['thieves-tools'] },
    })
    expect(group(fighter(), 'background:substitute-skill').patch(['stealth'])).toEqual({
      to: 'background', choices: { substituteSkills: ['stealth'] },
    })
  })

  it('a classe adicional dá o que a multiclasse dá (p. 164), gravado nela', () => {
    const multiclass = draftOf({
      class: 'fighter', level: 2, race: 'half-orc', background: 'soldier', multiclass: true,
      classChoices: classChoices({ skills: ['acrobatics', 'perception'] }),
      additionalClasses: [entry('rogue')],
    })
    const skills = group(multiclass, 'class:rogue:skills')
    expect(skills.description).toBe('Na multiclasse, a classe dá 1 perícia da lista da classe.')
    expect(skills.kind).toBe('radio')
    expect(skills.patch(['stealth'])).toEqual({ to: 'class', classId: 'rogue', primary: false, choices: { skills: ['stealth'] } })
    expect(group(multiclass, 'class:rogue:expertise').description).toBe(
      'Escolha 2 entre as suas perícias e as ferramentas de ladrão: o bônus de proficiência delas dobra.',
    )
  })

  it('a Especialização não oferece o que outra classe já dobra', () => {
    const clericRogue = draftOf({
      class: 'cleric', level: 2, race: 'half-orc', background: 'soldier', multiclass: true,
      classChoices: classChoices({ skills: ['insight', 'medicine'], subclass: 'knowledge-domain', subclassExtras: { skills: ['arcana', 'history'] } }),
      additionalClasses: [entry('rogue', { classChoices: classChoices({ skills: ['stealth'] }) })],
    })
    const expertise = group(clericRogue, 'class:rogue:expertise')
    expect(names(expertise)).not.toContain('Arcanismo')
    expect(names(expertise)).not.toContain('História')
    expect(expertise.hidden).toBe('Arcanismo e História não aparecem: já têm o bônus dobrado pela classe Clérigo (Domínio do Conhecimento).')
  })
})

describe('o que pende', () => {
  it('a substituta é opcional: só pende a marcada que deixou de valer', () => {
    const done = fighter({ classChoices: classChoices({ skills: ['acrobatics', 'perception'] }), backgroundChoices: { tools: ['dice-set'] } })
    const substitute = group(done, 'background:substitute-skill')
    expect(substitute).toMatchObject({ optional: true, kind: 'checkbox', counter: { chosen: 0, total: 1 } })
    expect(substitute.description).toBe('Intimidação vem também da raça Meio-Orc. Pelo livro, você pode escolher outra perícia no lugar (PHB p. 127).')
    expect(isGroupPending(substitute)).toBe(false)
    expect(view(done).firstPending).toBeNull()
    expect(isGroupPending({ ...substitute, needsChange: true })).toBe(true)
  })

  it('a escolha que falta, a que passou do limite e a feita', () => {
    const skills = group(fighter(), 'class:fighter:skills')
    expect(isGroupPending({ ...skills, counter: { chosen: 1, total: 2 } })).toBe(true)
    expect(isGroupPending({ ...skills, counter: { chosen: 3, total: 2 } })).toBe(true)
    expect(isGroupPending({ ...skills, counter: { chosen: 2, total: 2 } })).toBe(false)
  })
})
