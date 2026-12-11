import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within, act } from '@testing-library/react'
import { PlayScreen } from '../../PlayScreen'
import { usePlayStore } from '../../../stores/playStore'
import { addCondition } from '@rpg/rules/systems/dnd5e/utils/playState'
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { axeViolations } from '../../../../../test/axe'
import { liveRegions, openDraft, openPlayTab, resetPlay } from '../../__tests__/openPlay'

beforeEach(resetPlay)
afterEach(() => cleanup())

const playState = () => usePlayStore.getState().state!

/** Krusk (meio-orc bárbaro) com as armas dadas, numa classe e nível. */
function krusk(itemIds: string[] = ['greataxe'], patch: Partial<CharacterDraft> = {}): CharacterDraft {
  const d = structuredClone(COMPLETE_DRAFT)
  d.equipment.purchasedItems = itemIds.map(itemId => ({ itemId, quantity: 1, source: 'purchased' as const }))
  return { ...d, ...patch }
}

function openActions(draft: CharacterDraft = krusk()) {
  openDraft(draft)
  render(<PlayScreen />)
  openPlayTab('Ações')
}

const group = (name: RegExp) => screen.getByRole('heading', { level: 2, name }).closest('section')!
const item = (id: string) => screen.getByTestId(`action-${id}`)

describe('ActionsTab — o que fazer em cada momento do turno', () => {
  it('no topo, os Favoritos e o turno; depois os grupos Ação, Ação bônus, Reação e Outras', async () => {
    openActions()
    const titles = screen.getAllByRole('heading', { level: 2 }).map(h => h.textContent)
    expect(titles).toEqual(['Favoritos', 'Neste turno', 'Ação · livre', 'Ação bônus · livre', 'Reação · livre', 'Outras'])
    expect(await axeViolations(screen.getByRole('tabpanel'))).toEqual([])
  })

  it('Atacar traz as linhas de ataque e, dentro dela, o agarrão e o encontrão', () => {
    openActions()
    const action = group(/^Ação · livre/)
    expect(within(action).getByRole('heading', { level: 3, name: 'Atacar' })).toBeInTheDocument()
    expect(within(item('attack')).getByRole('button', { name: 'Machado Grande +5 · 1d12 + 3 cortante' })).toBeInTheDocument()
    // O agarrão e o encontrão ficam dentro de Atacar, sem "Usar" próprio.
    expect(within(item('attack')).getByRole('heading', { level: 4, name: 'Agarrar' })).toBeInTheDocument()
    expect(within(item('attack')).getByRole('heading', { level: 4, name: 'Dar um encontrão' })).toBeInTheDocument()
    expect(within(item('grapple')).queryByRole('button', { name: /^Usar/ })).toBeNull()
    expect(within(group(/^Ação bônus/)).getByRole('button', { name: 'Usar: Entrar em fúria' })).toBeInTheDocument()
    expect(item('rage-enter')).toHaveTextContent('gasta 1 Fúria — restam 2')
    expect(item('opportunity-attack')).toHaveTextContent('Quando um inimigo que você possa ver sai do seu alcance.')
    expect(within(group(/^Outras/)).getByRole('heading', { name: 'Interagir com um objeto' })).toBeInTheDocument()
    expect(within(item('interact')).queryByRole('button', { name: /^Usar/ })).toBeNull()
    // Sem duas armas leves, sem o ataque com a outra mão; o bárbaro não conjura.
    expect(screen.queryByTestId('action-two-weapon-fighting')).toBeNull()
    expect(screen.queryByTestId('action-cast-a-spell')).toBeNull()
  })

  it('toda ação tem a estrela, que a fixa nos Favoritos sem sair do lugar', () => {
    openActions()
    const star = within(item('dodge')).getByRole('button', { name: 'Favorito: Esquivar' })
    star.focus()
    fireEvent.click(star)
    expect(playState().favorites).toEqual(['action:dodge'])
    expect(star).toHaveAttribute('aria-pressed', 'true')
    expect(star).toHaveFocus()
    expect(screen.getByTestId('favorite-action:dodge')).toBeInTheDocument()
  })

  it('Caído: o aviso no topo diz o que a condição faz com o movimento, com o texto da condição', () => {
    openActions()
    expect(screen.queryByText('Caído.')).toBeNull()
    act(() => { usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'prone')) })
    expect(screen.getByText('Caído.').closest('p')).toHaveTextContent(
      'Caído. Só pode rastejar: cada 1,5 m custa 1,5 m adicional. Levantar-se custa metade do deslocamento e é impossível com deslocamento 0.',
    )
  })

  it('Usar gasta e marca a casa; o "Entrar em fúria" some e o foco vai ao título do grupo', () => {
    openActions()
    fireEvent.click(screen.getByRole('button', { name: 'Usar: Entrar em fúria' }))
    expect(playState().resourcesSpent).toEqual({ rage: 1 })
    expect(playState().activeEffects.map(a => a.id)).toEqual(['rage'])
    expect(playState().turn.bonusAction).toBe(true)
    const title = screen.getByRole('heading', { level: 2, name: /^Ação bônus · usada neste turno/ })
    expect(title).toHaveFocus()
    expect(within(group(/^Ação bônus/)).getByRole('button', { name: 'Usar: Encerrar a fúria' })).toBeInTheDocument()
    // O saldo e a casa marcada saem no número, anunciados.
    expect(liveRegions().some(r => r.textContent?.includes('ação bônus usada') && r.textContent.includes('Fúria — resta 1'))).toBe(true)
  })

  it('o Usar que fica (Desengajar) marca a ação e mantém o foco; a segunda ação só avisa', () => {
    openActions()
    const disengage = screen.getByRole('button', { name: 'Usar: Desengajar' })
    disengage.focus()
    fireEvent.click(disengage)
    expect(playState().turn.action).toBe(true)
    expect(disengage).toHaveFocus()
    expect(screen.getByRole('heading', { level: 2, name: /^Ação · usada neste turno/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Usar: Esconder' }))
    expect(screen.getByRole('status')).toHaveTextContent('Esconder: você já usou a ação deste turno (pág. 191).')
  })

  it('recusa sem uso: o aviso diz por quê, nada muda e o foco fica', () => {
    openActions()
    act(() => { usePlayStore.getState().run(st => ({ state: { ...st, resourcesSpent: { rage: 2 } }, notices: [] })) })
    const enter = screen.getByRole('button', { name: 'Usar: Entrar em fúria' })
    enter.focus()
    fireEvent.click(enter)
    expect(playState().activeEffects).toEqual([])
    expect(playState().turn.bonusAction).toBe(false)
    expect(screen.getByRole('status')).toHaveTextContent('Entrar em fúria: sem usos de Fúria: eles voltam num descanso longo.')
    expect(enter).toHaveFocus()
  })

  it('Esquivar Agarrado: o aviso diz que o benefício não vem, a ação fica marcada sem o efeito, e o foco fica', () => {
    openActions()
    act(() => { usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'grappled')) })
    const dodge = screen.getByRole('button', { name: 'Usar: Esquivar' })
    dodge.focus()
    fireEvent.click(dodge)
    expect(screen.getByRole('status')).toHaveTextContent('Esquivar sem o benefício: seu deslocamento está em 0, e o benefício se perde com o deslocamento em 0 (pág. 194). A ação conta.')
    expect(screen.getByRole('status')).not.toHaveTextContent('Regra em aberto')
    expect(playState().activeEffects).toEqual([])
    expect(playState().turn.action).toBe(true)
    expect(dodge).toHaveFocus()
  })

  it('o "?" abre o texto da ação, com a página; o da característica é o dela', () => {
    openActions()
    const help = within(item('dodge')).getByRole('button', { name: 'O que é: Esquivar' })
    expect(help).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(help)
    expect(help).toHaveAttribute('aria-expanded', 'true')
    expect(item('dodge')).toHaveTextContent('vantagem nos testes de resistência de Destreza')
    expect(item('dodge')).toHaveTextContent('(pág. 194)')
    fireEvent.click(within(item('rage-enter')).getByRole('button', { name: 'O que é: Entrar em fúria' }))
    expect(item('rage-enter')).toHaveTextContent('No seu turno, como ação bônus, entre em fúria por 1 minuto.')
  })

  it('Esconder leva à receita da Furtividade', () => {
    openActions()
    fireEvent.click(within(item('hide')).getByRole('button', { name: /^Furtividade:/ }))
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Furtividade')
  })

  it('Levantar-se só Caído; usado, some, o movimento mostra o que sobra e o foco vai ao título de Outras', () => {
    openActions()
    expect(screen.queryByTestId('action-stand-up')).toBeNull()
    act(() => { usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'prone')) })
    fireEvent.click(screen.getByRole('button', { name: 'Usar: Levantar-se' }))
    expect(playState().conditions).toEqual([])
    // Custa metade dos 9 m: a casa não fica marcada e mostra os 4,5 m que restam.
    const movement = within(screen.getByRole('group', { name: 'Neste turno' })).getByRole('button', { name: /^Movimento/ })
    expect(movement).toHaveAttribute('aria-pressed', 'false')
    expect(movement).toHaveAccessibleName('Movimento: 4,5 m')
    expect(screen.queryByTestId('action-stand-up')).toBeNull()
    expect(screen.getByRole('heading', { level: 2, name: /^Outras/ })).toHaveFocus()
  })

  it('com duas armas leves, o ataque com a outra mão aparece na ação bônus', () => {
    openActions(krusk(['handaxe', 'shortsword']))
    expect(within(group(/^Ação bônus/)).getByRole('button', { name: 'Usar: Atacar com a outra mão' })).toBeInTheDocument()
  })

  it('sem nenhuma ação bônus listada, o grupo diz quando se tem uma; quem conjura vê Conjurar uma Magia, que leva à aba Magia', () => {
    openActions(krusk(['dagger'], { class: 'wizard' }))
    // Sem afirmar que ele tem alguma: o mago 1 não tem.
    expect(group(/^Ação bônus/)).toHaveTextContent(
      'Nenhuma ação bônus listada para a sua ficha. Você só tem ação bônus quando uma característica, magia ou outra habilidade diz que algo pode ser feito como ação bônus (pág. 191): se a sua ficha tiver alguma, o texto está na aba Regras.',
    )
    fireEvent.click(within(item('cast-a-spell')).getByRole('button', { name: 'Abrir a aba Magia' }))
    expect(screen.getByRole('tab', { name: 'Magia' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Magia' })).toHaveFocus()
  })

  it('o tiefling bárbaro conjura pelo traço, mas em fúria Conjurar uma Magia sai da aba (pág. 48)', () => {
    openActions(krusk(['greataxe'], { race: 'tiefling' }))
    expect(item('cast-a-spell')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Usar: Entrar em fúria' }))
    expect(screen.queryByTestId('action-cast-a-spell')).toBeNull()
    expect(playState().turn.action).toBe(false)
  })

  it('o Frenesi se escolhe ao entrar em fúria pela aba também', () => {
    openActions(krusk(['greataxe'], { level: 3, classChoices: { ...structuredClone(COMPLETE_DRAFT.classChoices), subclass: 'berserker' } }))
    fireEvent.click(within(item('rage-enter')).getByRole('checkbox', { name: 'Frenesi (ao terminar, +1 nível de exaustão)' }))
    fireEvent.click(screen.getByRole('button', { name: 'Usar: Entrar em fúria' }))
    expect(playState().activeEffects).toEqual([expect.objectContaining({ id: 'rage', option: 'frenzy' })])
  })
})

describe('ActionsTab — as magias de ação bônus e de reação do grimório (onda grimorio)', () => {
  /** Clérigo 3 com Palavra Curativa (ação bônus) e mago 1 com Escudo Arcano (reação). */
  const caster: CharacterDraft = {
    ...krusk(['dagger']),
    class: 'cleric',
    level: 4,
    abilityScores: { STR: 10, DEX: 14, CON: 14, INT: 14, WIS: 16, CHA: 10 },
    spellChoices: { cantrips: ['sacred-flame'], spells: ['healing-word', 'cure-wounds'] },
    additionalClasses: [{
      classId: 'wizard', level: 1, classChoices: structuredClone(COMPLETE_DRAFT.classChoices),
      spellChoices: { cantrips: ['fire-bolt'], spells: ['shield'] }, asiChoices: [], hpRolls: [],
    }],
    multiclass: true,
  }
  const spell = (key: string, id: string) => screen.getByTestId(`spell-${key}-${id}`)

  it('cada uma no grupo dela, com o Conjurar; Conjurar uma Magia leva à aba Magia, sem "Usar" próprio', () => {
    openActions(caster)
    expect(within(group(/^Ação bônus/)).getByRole('heading', { name: 'Palavra Curativa' })).toBeInTheDocument()
    expect(spell('class:cleric', 'healing-word')).toHaveTextContent('Magia · Clérigo')
    expect(within(group(/^Reação/)).getByRole('heading', { name: 'Escudo Arcano' })).toBeInTheDocument()
    expect(spell('class:wizard', 'shield')).toHaveTextContent('1 reação, que você faz quando é atingido por um ataque ou alvo da magia mísseis mágicos.')
    // As de 1 ação saem pela aba Magia: aqui, nem elas nem o "Usar" de Conjurar uma Magia, que o Conjurar marca.
    expect(screen.queryByTestId('spell-class:cleric-cure-wounds')).toBeNull()
    expect(within(item('cast-a-spell')).queryByRole('button', { name: /^Usar/ })).toBeNull()
    // Com a magia de ação bônus listada, o grupo não diz que não há nenhuma.
    expect(group(/^Ação bônus/)).not.toHaveTextContent('Nenhuma ação bônus listada')
  })

  it('o Conjurar abre a folha da aba Magia, marca a casa do turno e o foco volta a ele', () => {
    openActions(caster)
    const button = within(spell('class:wizard', 'shield')).getByRole('button', { name: 'Conjurar: Escudo Arcano' })
    button.focus()
    fireEvent.click(button)
    const sheet = screen.getByRole('dialog', { name: 'Escudo Arcano' })
    // Alcance pessoal: é sempre em você.
    expect(sheet).toHaveTextContent('Em você: o alcance é pessoal.')
    fireEvent.click(within(sheet).getByRole('button', { name: 'Conjurar' }))
    expect(playState().turn.reaction).toBe(true)
    expect(playState().activeEffects.map(a => a.id)).toEqual(['spell:shield'])
    expect(playState().spellSlotsSpent[0]).toBe(1)
    expect(button).toHaveFocus()
    expect(screen.getByRole('heading', { level: 2, name: /^Reação · usada neste turno/ })).toBeInTheDocument()
  })

  it('a mesma magia em duas conjurações: o nome do Conjurar diz qual (o Escudo Arcano do mago e do Iniciado em Magia)', () => {
    // O 5º nível: clérigo 4 e mago 1. O talento está no Incremento do 4º nível do clérigo, e só vale
    // com o nível da classe que o alcança.
    openActions({
      ...caster,
      level: 5,
      asiChoices: [{ kind: 'feat', featId: 'iniciado-em-magia' }],
      featSelections: { 'iniciado-em-magia': { spellClass: 'wizard', cantrips: ['light', 'mage-hand'], spells: ['shield'] } },
    })
    const reaction = group(/^Reação/)
    expect(within(reaction).getAllByRole('button', { name: /^Conjurar: Escudo Arcano/ }).map(b => b.getAttribute('aria-label'))).toEqual([
      'Conjurar: Escudo Arcano — Mago',
      'Conjurar: Escudo Arcano — Iniciado em Magia (Mago)',
    ])
    // Cada um abre a folha da sua conjuração: a do talento sai pelo uso dele.
    fireEvent.click(within(reaction).getByRole('button', { name: 'Conjurar: Escudo Arcano — Iniciado em Magia (Mago)' }))
    expect(screen.getByRole('dialog', { name: 'Escudo Arcano' })).toHaveTextContent('O uso de Iniciado em Magia (Mago)')
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    // A que só está numa conjuração fica com o nome curto.
    expect(within(group(/^Ação bônus/)).getByRole('button', { name: 'Conjurar: Palavra Curativa' })).toBeInTheDocument()
  })
})
