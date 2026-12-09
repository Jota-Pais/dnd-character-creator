import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { PlayScreen } from '../../PlayScreen'
import { usePlayStore } from '../../../stores/playStore'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { axeViolations } from '../../../../../test/axe'
import { liveRegions, openDraft, openKrusk, resetPlay } from '../../__tests__/openPlay'
import { FIGHTER_INITIATE, RAGE, TIEFLING_BARBARIAN, WARLOCK_TOME, WIZARD_3, warlock3 } from './ruleFixtures'

beforeEach(resetPlay)
afterEach(() => cleanup())

function openRules(draft?: CharacterDraft) {
  if (draft) openDraft(draft)
  else openKrusk()
  render(<PlayScreen />)
  fireEvent.click(screen.getByRole('tab', { name: 'Regras' }))
  return screen.getByRole('tabpanel')
}

/** A seção da aba pelo título dela (o `Section`, um h2 de verdade). */
function section(panel: HTMLElement, title: string): HTMLElement {
  return within(panel).getByRole('heading', { name: title, level: 2 }).closest('section')!
}

/** O "O que rolar" da folha da magia: o título dele e o bloco embaixo. */
function recipeOf(sheet: HTMLElement): HTMLElement | null {
  return within(sheet).queryByRole('heading', { name: 'O que rolar' })?.closest('section') ?? null
}

describe('RulesTab: as listas e as folhas', () => {
  it('mago 3 vê Mísseis Mágicos no 1º nível e abre o texto completo', async () => {
    const panel = openRules(WIZARD_3)
    const spells = section(panel, 'Magias')
    expect(within(spells).getByRole('heading', { name: 'Truques', level: 3 })).toBeInTheDocument()
    expect(within(spells).getByRole('heading', { name: '2º nível', level: 3 })).toBeInTheDocument()
    const missile = within(spells).getByRole('button', { name: /^Mísseis Mágicos/ })
    missile.focus() // o toque foca o botão no navegador; o fireEvent não
    fireEvent.click(missile)
    expect(screen.getByRole('button', { name: 'Fechar' })).toHaveFocus()

    const dialog = screen.getByRole('dialog', { name: 'Mísseis Mágicos' })
    expect(dialog).toHaveTextContent('1º nível de evocação')
    expect(dialog).toHaveTextContent('36 metros')
    expect(dialog).toHaveTextContent('V, S')
    expect(dialog).toHaveTextContent('1d4 + 1 de dano de energia')
    expect(dialog).toHaveTextContent('Em níveis superiores')
    expect(await axeViolations(dialog)).toEqual([])

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(missile).toHaveFocus()
  })

  it('a linha diz o tempo de conjuração ao lado do nome; concentração e ritual vão na linha de baixo e na duração', () => {
    const panel = openRules(WIZARD_3)
    const detect = within(panel).getByRole('button', { name: 'Detectar Magia 1 ação' })
    expect(detect).toHaveAccessibleDescription('concentração · ritual')
    fireEvent.click(detect)
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('(ritual)')
    expect(dialog).toHaveTextContent('Concentração, até 10 minutos')
  })

  it('a folha do truque diz o que rolar; o dano abre a receita como passo dela, com o "←" de volta à magia', () => {
    const panel = openRules(WIZARD_3)
    const bolt = within(section(panel, 'Magias')).getByRole('button', { name: /^Raio de Fogo/ })
    bolt.focus()
    fireEvent.click(bolt)
    const sheet = screen.getByRole('dialog', { name: 'Raio de Fogo' })
    const recipe = recipeOf(sheet)!
    // Mago 3 humano: proficiência +2, INT 16 (+3); o truque ainda no primeiro degrau.
    expect(within(recipe).getByRole('button', { name: 'Raio de Fogo — ataque: 1d20 + 5' })).toBeInTheDocument()
    const damageButton = within(recipe).getByRole('button', { name: 'Raio de Fogo — dano: 1d10 fogo' })
    damageButton.focus()
    fireEvent.click(damageButton)
    const step = screen.getByRole('dialog', { name: 'Raio de Fogo — dano' })
    // Uma folha só: a receita é um passo da folha da magia, nunca outra folha por cima.
    expect(screen.getAllByRole('dialog')).toEqual([step])
    expect(within(step).getByRole('heading', { name: 'Raio de Fogo — dano' })).toHaveFocus()

    fireEvent.click(within(step).getByRole('button', { name: 'Voltar à magia' }))
    expect(screen.getByRole('dialog', { name: 'Raio de Fogo' })).toBeInTheDocument()
    expect(damageButton).toHaveFocus()

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(bolt).toHaveFocus()
  })

  it('a magia sem receita (a Luz, só no texto; Mísseis Mágicos, de um lote que ainda não chegou) fica só com o texto', () => {
    const spells = section(openRules(WIZARD_3), 'Magias')
    for (const name of [/^Luz/, /^Mísseis Mágicos/]) {
      fireEvent.click(within(spells).getByRole('button', { name }))
      expect(recipeOf(screen.getByRole('dialog'))).toBeNull()
      fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    }
  })

  it('bruxo do Tomo: a Chama Sagrada do Livro das Sombras usa a CD do bruxo', () => {
    const panel = openRules(WARLOCK_TOME)
    fireEvent.click(within(panel).getByRole('button', { name: /^Chama Sagrada/ }))
    // CAR 8 do Krusk: CD 8 + 2 − 1.
    expect(recipeOf(screen.getByRole('dialog'))).toHaveTextContent('TR de Destreza do alvo (CD 9): no sucesso, nenhum dano.')
  })

  it('bruxo do Tomo: os truques do Livro das Sombras dizem de onde vêm, como na Revisão', () => {
    const spells = section(openRules(WARLOCK_TOME), 'Magias')
    expect(within(spells).getByRole('button', { name: /^Orientação/ })).toHaveAccessibleDescription(/Truques do Livro das Sombras/)
    expect(spells).not.toHaveTextContent('Segredo Mágico')
    fireEvent.click(within(spells).getByRole('button', { name: /^Chama Sagrada/ }))
    expect(screen.getByRole('dialog', { name: 'Chama Sagrada' })).toHaveTextContent('Truque de evocação · Truques do Livro das Sombras')
  })

  it('o mago também vê as características da classe e da subclasse', () => {
    const features = section(openRules(WIZARD_3), 'Características de classe')
    expect(within(features).getByRole('button', { name: /^Recuperação Arcana/ })).toBeInTheDocument()
  })

  it('bárbaro vê a Fúria; meio-orc vê Ataques Selvagens; sem magias', async () => {
    const panel = openRules()
    expect(within(panel).queryByRole('heading', { name: 'Magias' })).not.toBeInTheDocument()

    const rage = within(panel).getByRole('button', { name: 'Fúria 1º nível' })
    expect(rage).toHaveAccessibleDescription('No seu turno, como ação bônus, entre em fúria por 1 minuto.')
    fireEvent.click(rage)
    expect(screen.getByRole('dialog', { name: 'Fúria' })).toHaveTextContent('Bárbaro · 1º nível')
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))

    const traits = section(panel, 'Traços raciais')
    fireEvent.click(within(traits).getByRole('button', { name: /^Ataques Selvagens/ }))
    expect(screen.getByRole('dialog', { name: 'Ataques Selvagens' })).toHaveTextContent('acerto crítico')
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))

    // A Visão no Escuro fica no alcance da raça (`darkvision`), fora de `traits`: aparece mesmo assim.
    fireEvent.click(within(traits).getByRole('button', { name: 'Visão no Escuro 18 m' }))
    const darkvision = screen.getByRole('dialog', { name: 'Visão no Escuro' })
    expect(darkvision).toHaveTextContent('Você enxerga na penumbra a até 18 m como se fosse luz plena')
    expect(await axeViolations(darkvision)).toEqual([])
  })

  it('guerreiro com Iniciado em Magia: o bloco do talento, com os truques e a magia de 1º com o uso escrito', () => {
    const spells = section(openRules(FIGHTER_INITIATE), 'Magias')
    expect(within(spells).getByRole('heading', { name: 'Iniciado em Magia (Clérigo)', level: 3 })).toBeInTheDocument()
    expect(within(spells).getByRole('heading', { name: 'Truques', level: 4 })).toBeInTheDocument()
    expect(within(spells).getByRole('heading', { name: '1º nível — 1×/descanso longo, no menor nível possível', level: 4 })).toBeInTheDocument()
    expect(within(spells).getByRole('button', { name: /^Chama Sagrada/ })).toBeInTheDocument()
    expect(within(spells).getByRole('button', { name: /^Orientação/ })).toBeInTheDocument()

    fireEvent.click(within(spells).getByRole('button', { name: /^Curar Ferimentos/ }))
    expect(screen.getByRole('dialog', { name: 'Curar Ferimentos' })).toHaveTextContent(
      '1º nível de evocação · Iniciado em Magia (Clérigo) · 1×/descanso longo, no menor nível possível',
    )
  })

  it('feiticeiro dracônico 6: a escolha sai com o rótulo da Revisão ("Tipo de dano" na Afinidade Elemental)', () => {
    const sorcerer: CharacterDraft = {
      ...structuredClone(COMPLETE_DRAFT),
      name: 'Vex',
      class: 'sorcerer',
      level: 6,
      classChoices: {
        ...structuredClone(EMPTY_DRAFT.classChoices),
        skills: ['arcana', 'persuasion'],
        subclass: 'draconic-bloodline',
        progressionChoices: { 'draconic-ancestor-1': ['blue'] },
      },
    }
    const features = section(openRules(sorcerer), 'Características de classe')

    // Na lista, a escolha feita é a linha de baixo, no lugar da primeira frase.
    const affinityLine = within(features).getByRole('button', { name: /^Afinidade Elemental/ })
    expect(affinityLine).toHaveAccessibleDescription('Tipo de dano: elétrico (ancestral Azul)')
    fireEvent.click(affinityLine)
    const affinity = screen.getByRole('dialog', { name: 'Afinidade Elemental' })
    expect(affinity).toHaveTextContent('Tipo de dano: elétrico (ancestral Azul)')
    expect(affinity).not.toHaveTextContent('Escolha:')
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))

    fireEvent.click(within(features).getByRole('button', { name: /^Ancestral Dracônico/ }))
    expect(screen.getByRole('dialog', { name: 'Ancestral Dracônico' })).toHaveTextContent('Escolha: Azul (dano elétrico)')
  })

  // Adepto Elemental (pág. 167): o tipo escolhido no criador sai ao lado do talento, com o rótulo da
  // Revisão e do PDF (getCharacterFeats, `chosen`), como a Afinidade Elemental acima.
  it('mago 4 com o Adepto Elemental (fogo): a folha do talento diz o tipo de dano', () => {
    const adept: CharacterDraft = {
      ...structuredClone(WIZARD_3),
      level: 4,
      asiChoices: [{ kind: 'feat', featId: 'adepto-elemental' }],
      featSelections: { 'adepto-elemental': { damageType: 'fire' } },
    }
    const feats = section(openRules(adept), 'Talentos')
    fireEvent.click(within(feats).getByRole('button', { name: 'Adepto Elemental Incremento nv 4' }))
    const sheet = screen.getByRole('dialog', { name: 'Adepto Elemental' })
    expect(sheet).toHaveTextContent('Talento · Incremento nv 4')
    expect(sheet).toHaveTextContent('Tipo de dano: fogo')
    expect(sheet).not.toHaveTextContent('Escolha:')
  })

  describe('em fúria não se conjura (p. 48): a regra vale para toda magia', () => {
    it('tiefling bárbaro: sob o título das Magias e na folha da magia inata', () => {
      const spells = section(openRules(TIEFLING_BARBARIAN), 'Magias')
      expect(within(spells).getByText(RAGE)).toBeInTheDocument()

      fireEvent.click(within(spells).getByRole('button', { name: /^Repreensão Infernal/ }))
      expect(screen.getByRole('dialog', { name: 'Repreensão Infernal' })).toHaveTextContent(RAGE)
      fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))

      fireEvent.click(within(spells).getByRole('button', { name: /^Taumaturgia/ }))
      expect(screen.getByRole('dialog', { name: 'Taumaturgia' })).toHaveTextContent(RAGE)
    })

    it('sem a Fúria, nada novo: o mago não vê a linha nem na seção nem na folha', () => {
      const spells = section(openRules(WIZARD_3), 'Magias')
      expect(spells).not.toHaveTextContent('em fúria')
      fireEvent.click(within(spells).getByRole('button', { name: /^Mísseis Mágicos/ }))
      expect(screen.getByRole('dialog', { name: 'Mísseis Mágicos' })).not.toHaveTextContent('em fúria')
    })
  })

  it('bruxo 5: as Invocações do 2º e do 5º nível são grupos distintos, com o nível no título', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const warlock5 = { ...warlock3({ 'warlock-pact-boon-3': ['pact-of-the-tome'], 'warlock-invocations-5': ['idioma-bestial'] }), level: 5 }
    const features = section(openRules(warlock5), 'Características de classe')
    expect(within(features).getByRole('heading', { name: 'Invocações Místicas (2º nível)', level: 3 })).toBeInTheDocument()
    expect(within(features).getByRole('heading', { name: 'Invocações Místicas (5º nível)', level: 3 })).toBeInTheDocument()
    expect(within(features).getByRole('heading', { name: 'Dádiva do Pacto', level: 3 })).toBeInTheDocument()
    expect(errors.mock.calls.flat().join(' ')).not.toContain('same key')
    errors.mockRestore()
  })

  it('as regras de todo personagem: as ações em combate, as condições (com a exaustão) e o descanso', async () => {
    const panel = openRules()
    expect(within(panel).getAllByRole('heading', { level: 2 }).map(h => h.textContent)).toEqual([
      'Características de classe', 'Traços raciais', 'Ações em combate', 'Condições', 'Descanso',
    ])

    const grapple = within(section(panel, 'Ações em combate')).getByRole('button', { name: 'Agarrar dentro de Atacar' })
    grapple.focus()
    fireEvent.click(grapple)
    const sheet = screen.getByRole('dialog', { name: 'Agarrar' })
    expect(sheet).toHaveTextContent('Ação em combate · dentro de Atacar · pág. 197')
    expect(sheet).toHaveTextContent('Se você vencer, ele fica agarrado.')
    fireEvent.click(within(sheet).getByRole('button', { name: 'Fechar' }))
    expect(grapple).toHaveFocus()

    fireEvent.click(within(section(panel, 'Ações em combate')).getByRole('button', { name: 'Ataque de oportunidade reação' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('Gatilho: um inimigo que você possa ver sai do seu alcance')
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))

    fireEvent.click(within(section(panel, 'Condições')).getByRole('button', { name: /^Exaustão/ }))
    const exhaustion = screen.getByRole('dialog', { name: 'Exaustão' })
    expect(exhaustion).toHaveTextContent('Condição · pág. 292')
    expect(exhaustion).toHaveTextContent('Níveis de exaustão')
    expect(exhaustion).toHaveTextContent('Nível 6: Morte')
    expect(await axeViolations(exhaustion)).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))

    fireEvent.click(within(section(panel, 'Descanso')).getByRole('button', { name: /^Descanso longo/ }))
    expect(screen.getByRole('dialog', { name: 'Descanso longo' }))
      .toHaveTextContent('igual à metade da quantidade total de Dados de Vida do personagem (no mínimo 1).')
  })

  it('a estrela fixa nos Favoritos a ação da ficha e a magia do grimório; a regra sem favorito não tem', () => {
    const panel = openRules()
    const combat = section(panel, 'Ações em combate')
    const dodge = within(combat).getByRole('button', { name: 'Favorito: Esquivar' })
    expect(dodge).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(dodge)
    expect(dodge).toHaveAttribute('aria-pressed', 'true')
    expect(usePlayStore.getState().state?.favorites).toEqual(['action:dodge'])
    // Conjurar uma Magia só vale para quem conjura, e o bárbaro não conjura: a regra fica, sem a estrela.
    expect(within(combat).getByRole('button', { name: /^Conjurar uma Magia/ })).toBeInTheDocument()
    expect(within(combat).queryByRole('button', { name: 'Favorito: Conjurar uma Magia' })).not.toBeInTheDocument()
    expect(within(section(panel, 'Condições')).queryByRole('button', { name: /^Favorito/ })).not.toBeInTheDocument()
    cleanup()

    resetPlay()
    const spells = section(openRules(WIZARD_3), 'Magias')
    fireEvent.click(within(spells).getByRole('button', { name: 'Favorito: Mísseis Mágicos' }))
    expect(usePlayStore.getState().state?.favorites).toEqual(['spell:class:wizard/magic-missile'])
  })

  it('sem axe a reclamar na aba inteira', async () => {
    expect(await axeViolations(openRules(FIGHTER_INITIATE))).toEqual([])
  })
})

describe('RulesTab: a busca', () => {
  /** O campo de busca da aba. */
  const searchBox = () => screen.getByRole('searchbox', { name: 'Buscar regra, ação ou condição' })
  const type = (text: string) => fireEvent.change(searchBox(), { target: { value: text } })
  const sectionTitles = (panel: HTMLElement) => within(panel).queryAllByRole('heading', { level: 2 }).map(h => h.textContent)

  it('o campo no topo, com o exemplo; o resultado aparece enquanto se digita, sem acento nem maiúscula', () => {
    const panel = openRules()
    expect(searchBox()).toHaveAttribute('placeholder', 'Ex.: agarrar, caído, descanso')
    type('CAIDO')
    expect(sectionTitles(panel)).toEqual(['Condições'])
    expect(within(panel).getByRole('button', { name: /^Caído/ })).toBeInTheDocument()
    expect(within(panel).queryByRole('button', { name: /^Fúria/ })).not.toBeInTheDocument()

    type('agarrar')
    expect(sectionTitles(panel)[0]).toBe('Ações em combate')
    type('descanso')
    expect(sectionTitles(panel)[0]).toBe('Descanso')
  })

  it('a região viva já existe vazia e diz quantas linhas a busca achou; nada achado, a tela também diz', async () => {
    const panel = openRules()
    // As regiões da aba antes da busca (a do campo, para o erro, e a da busca), todas vazias.
    const before = liveRegions().filter(r => panel.contains(r))
    expect(before.map(r => r.textContent)).toEqual(before.map(() => ''))

    type('agarrar')
    const region = before.find(r => r.textContent === '1 resultado.')!
    expect(region).toBeDefined()
    type('descanso')
    expect(region).toHaveTextContent('5 resultados.')

    type('xyzzy')
    expect(region).toHaveTextContent('Nada encontrado.')
    expect(within(panel).getAllByText('Nada encontrado.').filter(el => !region.contains(el))).toHaveLength(1)
    expect(sectionTitles(panel)).toEqual([])
    expect(await axeViolations(panel)).toEqual([])
  })

  it('o ✕ limpa a busca, devolve todas as seções e o foco ao campo', () => {
    const panel = openRules()
    type('caído')
    fireEvent.click(screen.getByRole('button', { name: 'Limpar a busca' }))
    expect(searchBox()).toHaveValue('')
    expect(searchBox()).toHaveFocus()
    expect(sectionTitles(panel)).toEqual(['Características de classe', 'Traços raciais', 'Ações em combate', 'Condições', 'Descanso'])
  })

  it('a linha achada abre a folha dela, e o foco volta à linha ao fechar', () => {
    const panel = openRules(WIZARD_3)
    type('misseis')
    const missile = within(panel).getByRole('button', { name: /^Mísseis Mágicos/ })
    missile.focus()
    fireEvent.click(missile)
    expect(screen.getByRole('dialog', { name: 'Mísseis Mágicos' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(missile).toHaveFocus()
  })

  it('trocar de aba limpa a busca', () => {
    openRules()
    type('caído')
    fireEvent.click(screen.getByRole('tab', { name: 'Estado' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Regras' }))
    expect(searchBox()).toHaveValue('')
  })

  it('o arrasto de lado que começa no campo de busca não troca de aba; fora dele, troca', () => {
    const panel = openRules()
    type('caído')
    // Para a direita, a aba anterior (Estado): Regras é a última, e o arrasto para a esquerda não iria a lugar nenhum.
    const drag = (el: Element) => {
      fireEvent.touchStart(el, { touches: [{ clientX: 200, clientY: 400 }] })
      fireEvent.touchMove(el, { touches: [{ clientX: 260, clientY: 400 }] })
      fireEvent.touchEnd(el, { touches: [], changedTouches: [{ clientX: 320, clientY: 400 }] })
    }
    drag(searchBox())
    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('Regras')
    expect(searchBox()).toHaveValue('caído')
    drag(within(panel).getByRole('heading', { name: 'Condições' }))
    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('Estado')
  })
})
