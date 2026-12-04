import { describe, it, expect, beforeEach } from 'vitest'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { BACKGROUNDS, getBackground } from '@rpg/rules/systems/dnd5e/utils/backgroundUtils'
import { CLASSES } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { useCharacterStore } from '../../../../stores/characterStore'
import {
  describeBackgroundChange,
  describeBackgroundChoices,
  describeOverlaps,
  getBackgroundCatalog,
  getBackgroundChoiceLosses,
  getBackgroundFocus,
  getBackgroundGains,
  getBackgroundStepView,
} from '../useBackgroundStepView'

/** Uma ficha com o antecedente e o que o teste passa. */
function draftOf(background: string | null, patch: Partial<CharacterDraft> = {}): CharacterDraft {
  return { ...structuredClone(EMPTY_DRAFT), background, ...patch }
}

const fighter = (background: string | null, patch: Partial<CharacterDraft> = {}) => draftOf(background, { class: 'fighter', ...patch })
const background = (id: string) => getBackground(id)!
/** O "Você ganha" como rótulo → valor. */
const gains = (id: string) => Object.fromEntries(getBackgroundGains(background(id)).map(gain => [gain.label, gain.value]))
/** O guerreiro com Atletismo e Percepção escolhidas na classe. */
const athleticFighter = (bg: string | null, patch: Partial<CharacterDraft> = {}) =>
  fighter(bg, { classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['athletics', 'perception'] }, ...patch })

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
})

describe('a lista dos antecedentes', () => {
  it('sem a Ajuda: a ordem do livro, com a primeira frase e as perícias de cada um, sem destaque', () => {
    const catalog = getBackgroundCatalog(fighter(null), false)
    expect(catalog.help).toBeNull()
    expect(catalog.items.map(item => item.id)).toEqual(BACKGROUNDS.map(item => item.id))
    expect(catalog.items.some(item => item.suggested || item.badge)).toBe(false)
    expect(catalog.items[0]).toMatchObject({
      name: 'Acólito',
      line: 'Você passou a vida a serviço de um templo de uma divindade ou panteão específico, atuando como intermediário entre o reino dos mortais e o divino.',
      note: 'Perícias: Intuição e Religião',
    })
  })

  it('com a Ajuda e sem a classe: a ordem do livro, e a faixa pede a classe antes', () => {
    const catalog = getBackgroundCatalog(draftOf(null), true)
    expect(catalog.help).toBe('Escolha a classe antes, e a Ajuda mostra o antecedente que o livro sugere para ela.')
    expect(catalog.items.map(item => item.id)).toEqual(BACKGROUNDS.map(item => item.id))
    expect(catalog.items.some(item => item.suggested || item.badge)).toBe(false)
  })

  it('com a Ajuda e a classe: o que o livro sugere vem primeiro, com o selo e a página', () => {
    const catalog = getBackgroundCatalog(fighter(null), true)
    expect(catalog.help).toBe('O livro sugere Soldado para Guerreiro (PHB p. 84).')
    expect(catalog.items[0]).toMatchObject({ id: 'soldier', suggested: true, badge: 'Sugestão do livro' })
    expect(catalog.items.slice(1).map(item => item.id)).toEqual(BACKGROUNDS.map(item => item.id).filter(id => id !== 'soldier'))
    expect(catalog.items.slice(1).some(item => item.suggested || item.badge)).toBe(false)
  })

  it('toda classe tem a sugestão do livro na lista', () => {
    for (const cls of CLASSES) {
      const catalog = getBackgroundCatalog(draftOf(null, { class: cls.id }), true)
      expect(catalog.items[0].badge, cls.id).toBe('Sugestão do livro')
      expect(catalog.help, cls.id).toMatch(new RegExp(`^O livro sugere ${catalog.items[0].name} para ${cls.name} \\(PHB p\\. \\d+\\)\\.$`))
    }
  })
})

describe('o antecedente escolhido', () => {
  it('o "Você ganha": as perícias sempre; as ferramentas, fixas e à escolha, e os idiomas, quando ele os dá', () => {
    expect(gains('soldier')).toEqual({ Perícias: 'Atletismo e Intimidação', Ferramentas: 'Veículos Terrestres e 1 conjunto de jogos à sua escolha' })
    expect(gains('acolyte')).toEqual({ Perícias: 'Intuição e Religião', Idiomas: '2 à sua escolha' })
    expect(gains('guild-artisan')).toEqual({
      Perícias: 'Intuição e Persuasão',
      Ferramentas: '1 ferramenta de artesão à sua escolha',
      Idiomas: '1 à sua escolha',
    })
    expect(gains('outlander')).toMatchObject({ Ferramentas: '1 instrumento musical à sua escolha', Idiomas: '1 à sua escolha' })
    expect(gains('urchin')).toEqual({ Perícias: 'Prestidigitação e Furtividade', Ferramentas: 'Kit de Disfarce e Ferramentas de Ladrão' })
  })

  it('onde ficam as escolhas que ele abre, pelas etapas donas delas', () => {
    expect(describeBackgroundChoices(background('acolyte'))).toBe('Na etapa Perícias e idiomas, você escolhe os idiomas. Na etapa Equipamento, os itens.')
    expect(describeBackgroundChoices(background('soldier'))).toBe('Na etapa Perícias e idiomas, você escolhe a ferramenta. Na etapa Equipamento, o item.')
    expect(describeBackgroundChoices(background('guild-artisan'))).toBe('Na etapa Perícias e idiomas, você escolhe a ferramenta e o idioma.')
    expect(describeBackgroundChoices(background('charlatan'))).toBe('Na etapa Equipamento, você escolhe o item.')
    expect(describeBackgroundChoices(background('sailor'))).toBeNull()
  })

  it('a característica com o texto inteiro, e a variante quando o livro a dá', () => {
    const soldier = getBackgroundFocus(fighter('soldier'), background('soldier'), false)
    expect(soldier.name).toBe('Soldado')
    expect(soldier.lead).toBe(background('soldier').description)
    expect(soldier.features).toEqual([{ name: 'Patente Militar', text: background('soldier').feature.description }])
    const sailor = getBackgroundFocus(fighter('sailor'), background('sailor'), false)
    expect(sailor.features.map(feature => feature.name)).toEqual([background('sailor').feature.name, 'Variante'])
    expect(sailor.features[1].text).toMatch(/^Pirata: /)
  })

  it('com a Ajuda, a faixa diz que é o que o livro sugere para a classe, com a página', () => {
    expect(getBackgroundFocus(fighter('soldier'), background('soldier'), true).help).toBe(
      'É o antecedente que o livro sugere para Guerreiro (PHB p. 84).',
    )
    expect(getBackgroundFocus(fighter('soldier'), background('soldier'), false).help).toBeNull()
    expect(getBackgroundFocus(fighter('sage'), background('sage'), true).help).toBeNull()
    expect(getBackgroundFocus(draftOf('soldier'), background('soldier'), true).help).toBeNull()
  })

  it('a perícia ou a ferramenta fixa que outra fonte também dá fixa: a troca opcional do livro, na etapa Perícias e idiomas', () => {
    expect(describeOverlaps(draftOf('soldier', { race: 'half-orc' }))).toBe(
      'O antecedente repete Intimidação, que você já tem da raça Meio-Orc. Pelo livro, você pode escolher outra perícia no lugar, na etapa Perícias e idiomas (PHB p. 127).',
    )
    expect(describeOverlaps(draftOf('hermit', { class: 'druid' }))).toBe(
      'O antecedente repete Kit de Herbalismo, que você já tem da classe Druida. Pelo livro, você pode escolher outra ferramenta no lugar, na etapa Perícias e idiomas (PHB p. 127).',
    )
    expect(describeOverlaps(draftOf('soldier', { race: 'elf' }))).toBeNull()
    expect(describeOverlaps(draftOf(null, { race: 'half-orc' }))).toBeNull()
  })
})

describe('trocar de antecedente', () => {
  it('apaga as escolhas que ele abriu nas outras etapas, cada uma com o escolhido, até o que ele deixa escolher', () => {
    const soldier = draftOf('soldier', { backgroundChoices: { tools: ['dice-set', 'playing-card-set'], items: { 'gaming-set': 'bone-dice' } } })
    expect(getBackgroundChoiceLosses(soldier)).toEqual(['a ferramenta (Conjunto de Dados)', 'o item (Dados de Osso)'])

    const acolyte = draftOf('acolyte', { backgroundChoices: { languages: ['elvish', 'dwarvish'] } })
    expect(getBackgroundChoiceLosses(acolyte)).toEqual(['os idiomas (Élfico e Anão)'])
    expect(getBackgroundChoiceLosses(draftOf('acolyte'))).toEqual([])
    expect(getBackgroundChoiceLosses(draftOf(null))).toEqual([])
  })

  it('a perícia escolhida no lugar da repetida só conta enquanto a repetição existe', () => {
    const choices = { backgroundChoices: { substituteSkills: ['perception'] } }
    expect(getBackgroundChoiceLosses(draftOf('soldier', { race: 'half-orc', ...choices }))).toEqual(['a perícia no lugar da repetida (Percepção)'])
    expect(getBackgroundChoiceLosses(draftOf('soldier', { race: 'elf', ...choices }))).toEqual([])
  })

  it('a pergunta antes da troca, com o que se perde', () => {
    expect(describeBackgroundChange('Soldado', 'Sábio', ['a ferramenta (Conjunto de Dados)', 'o item (Dados de Osso)'])).toEqual({
      title: 'Trocar Soldado por Sábio?',
      text: 'Trocar de antecedente apaga as escolhas que ele abriu nas outras etapas: a ferramenta (Conjunto de Dados) e o item (Dados de Osso).',
      confirmLabel: 'Trocar por Sábio',
      cancelLabel: 'Manter Soldado',
    })
  })
})

describe('a vista da etapa', () => {
  it('sem antecedente: a lista, sem o escolhido nem os avisos', () => {
    const view = getBackgroundStepView(athleticFighter(null), false)
    expect(view).toMatchObject({ backgroundId: null, focus: null, losses: [], caused: [] })
    expect(view.catalog.items).toHaveLength(BACKGROUNDS.length)
  })

  it('o antecedente que passou a repetir uma escolha de outra etapa avisa, com o caminho para trocar', () => {
    const view = getBackgroundStepView(athleticFighter('soldier'), false)
    expect(view.backgroundId).toBe('soldier')
    expect(view.focus?.name).toBe('Soldado')
    expect(view.caused).toEqual([
      'Atletismo, que o antecedente também dá, já está entre as escolhas da classe Guerreiro — troque lá por outra perícia',
    ])
    expect(getBackgroundStepView(athleticFighter('sage'), false).caused).toEqual([])
  })
})
