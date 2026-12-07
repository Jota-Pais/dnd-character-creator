import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { PlayScreen } from '../../PlayScreen'
import { usePlayStore } from '../../../stores/playStore'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { rollFavoriteId } from '@rpg/rules/systems/dnd5e/utils/favorites'
import { activateToggle, addCondition } from '@rpg/rules/systems/dnd5e/utils/playState'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { axeViolations } from '../../../../../test/axe'
import { openDraft, openKrusk, openPlayTab, resetPlay } from '../../__tests__/openPlay'

beforeEach(resetPlay)
afterEach(() => cleanup())

/** A ficha do Krusk em outra classe, sem as escolhas de classe (o selo vem do antecedente e da raça). */
const asClass = (cls: string, level: number, over: Partial<CharacterDraft['classChoices']> = {}): CharacterDraft => ({
  ...structuredClone(COMPLETE_DRAFT),
  class: cls,
  level,
  classChoices: { ...structuredClone(EMPTY_DRAFT.classChoices), ...over },
})

describe('ChecksTab', () => {
  it('mostra atributos, TR e perícias com o número da ficha; tocar abre a receita', () => {
    openKrusk()
    render(<PlayScreen />)
    openPlayTab('Testes')
    // Meio-orc: FOR 15 + 2 = 17 (+3); Atletismo com proficiência (marinheiro): +5.
    const athletics = screen.getByRole('button', { name: 'Atletismo proficiente 1d20 + 5' })
    expect(athletics).toHaveAttribute('aria-haspopup', 'dialog')
    fireEvent.click(athletics)
    expect(screen.getByRole('dialog', { name: 'Atletismo' })).toBeInTheDocument()
    expect(screen.getByTestId('recipe-formula')).toHaveTextContent('1d20 + 5')
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))

    // O atributo: o número na grade, e o toque abre o teste de atributo.
    expect(screen.getByRole('button', { name: /^Teste de Força: 1d20 \+ 3$/ })).toBeInTheDocument()
    expect(screen.getByText('Força 17')).toBeInTheDocument()
    // Bárbaro: TR de FOR e CON com proficiência; o de DES sem o selo.
    expect(screen.getByRole('button', { name: 'TR de Constituição proficiente 1d20 + 4' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'TR de Destreza 1d20 + 2' })).toBeInTheDocument()
    // A perícia sem proficiência fica sem selo.
    expect(screen.getByRole('button', { name: 'Acrobacia 1d20 + 2' })).toBeInTheDocument()
    expect(screen.queryByText('Lembretes')).toBeNull()
  })

  it('os títulos das seções são cabeçalhos', () => {
    openKrusk()
    render(<PlayScreen />)
    openPlayTab('Testes')
    for (const name of ['Atributos', 'Testes de resistência', 'Perícias', 'O que não se rola']) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument()
    }
  })

  it('cada linha tem a estrela dos Favoritos, com o nome da jogada', () => {
    openKrusk()
    render(<PlayScreen />)
    openPlayTab('Testes')
    const star = screen.getByRole('button', { name: 'Favorito: Furtividade' })
    fireEvent.click(star)
    expect(star).toHaveAttribute('aria-pressed', 'true')
    expect(usePlayStore.getState().state!.favorites).toEqual([rollFavoriteId('skill:stealth')])
    expect(screen.getByRole('button', { name: 'Favorito: TR de Força' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('condição ativa: o modo entra na linha e a linha condicional vira lembrete', () => {
    openKrusk()
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'poisoned'))
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'frightened'))
    render(<PlayScreen />)
    openPlayTab('Testes')
    const stealth = screen.getByRole('button', { name: 'Furtividade 1d20 + 2' })
    // Quem deu o modo vai na sublinha, que descreve o botão; o selo à vista.
    expect(stealth).toHaveAccessibleDescription('Desvantagem: Envenenado')
    expect(within(stealth).getByText('desvantagem')).toHaveAttribute('data-tone', 'warning')
    // O atributo também: o nome do botão diz o modo.
    expect(screen.getByRole('button', { name: 'Teste de Destreza: 1d20 + 2, com desvantagem (Envenenado)' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Lembretes' })).toBeInTheDocument()
    expect(screen.getByText(/fonte do seu medo/)).toBeInTheDocument()
  })

  // O número da linha é o modificador; o dado a mais da Bênção (e o a menos da Perdição) também se
  // rola, e aparece ao lado dele.
  it('a Bênção põe o "+1d4" ao lado do número, e a Perdição o "−1d4"', () => {
    openKrusk()
    usePlayStore.getState().run((st, sh) => activateToggle(st, sh, 'spell:bless', { now: 1 }))
    render(<PlayScreen />)
    openPlayTab('Testes')
    const save = screen.getByRole('button', { name: /^TR de Força proficiente 1d20 \+ \d+ \+ 1d4$/ })
    // O dado a mais diz de quem é, para quem lê a marca.
    expect(within(save).getByText(/^\+1d4/)).toHaveTextContent('+1d4 de Bênção')
    // A perícia não leva o dado: a Bênção é de ataque e TR.
    expect(within(screen.getByRole('button', { name: /^Atletismo/ })).queryByText(/1d4/)).toBeNull()
    cleanup()

    usePlayStore.getState().run((st, sh) => activateToggle(st, sh, 'spell:bane', { now: 2 }))
    render(<PlayScreen />)
    openPlayTab('Testes')
    const both = screen.getByRole('button', { name: /^TR de Força/ })
    expect(within(both).getByText(/^−1d4/)).toHaveTextContent('−1d4 de Perdição')
    expect(within(both).getByText(/^\+1d4/)).toHaveTextContent('+1d4 de Bênção')
  })

  it('paralisado: falha automática no TR de Destreza, na sublinha e no selo', () => {
    openKrusk()
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'paralyzed'))
    render(<PlayScreen />)
    openPlayTab('Testes')
    const save = screen.getByRole('button', { name: 'TR de Destreza 1d20 + 2' })
    expect(save).toHaveAccessibleDescription(/Falha automática: Paralisado/)
    expect(within(save).getByText('falha automática')).toBeInTheDocument()
  })

  it('o selo da especialização e o da meia proficiência', () => {
    // Ladino 1: Especialização em Furtividade (pág. 96).
    openDraft(asClass('rogue', 1, { skills: ['acrobatics', 'deception', 'stealth', 'investigation'], expertiseItems: ['stealth', 'thieves-tools'] }))
    render(<PlayScreen />)
    openPlayTab('Testes')
    // DES 14: +2, com a proficiência dobrada (+4).
    expect(screen.getByRole('button', { name: 'Furtividade especialização 1d20 + 6' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Acrobacia proficiente 1d20 + 4' })).toBeInTheDocument()
    cleanup()

    // Bardo 2: Versatilidade, metade da proficiência nos testes sem ela (pág. 54); nunca no TR.
    resetPlay()
    openDraft(asClass('bard', 2))
    render(<PlayScreen />)
    openPlayTab('Testes')
    expect(screen.getByRole('button', { name: 'Acrobacia meia proficiência 1d20 + 3' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Atletismo proficiente 1d20 + 5' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^TR de Força 1d20/ })).toBeInTheDocument()
  })

  it('a Percepção passiva e a CD de magia abrem o "de onde vem"', () => {
    openKrusk()
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'poisoned'))
    render(<PlayScreen />)
    openPlayTab('Testes')
    // Percepção com proficiência (marinheiro): 10 + 0 + 2 = 12; envenenado, −5.
    const passive = screen.getByRole('button', { name: 'Percepção passiva 7' })
    expect(passive).toHaveAccessibleDescription('Desvantagem: Envenenado (−5)')
    fireEvent.click(passive)
    expect(screen.getByRole('dialog', { name: 'Percepção passiva' })).toBeInTheDocument()
    expect(screen.getByTestId('source-value')).toHaveTextContent('7')
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    // O bárbaro não conjura: nenhuma CD de magia.
    expect(screen.queryByRole('button', { name: /^CD de magia/ })).toBeNull()
    cleanup()

    resetPlay()
    openDraft({ ...asClass('wizard', 1), race: 'human', abilityScores: { STR: 8, DEX: 14, CON: 14, INT: 15, WIS: 10, CHA: 10 } })
    render(<PlayScreen />)
    openPlayTab('Testes')
    // Humano: INT 16 (+3); proficiência +2.
    fireEvent.click(screen.getByRole('button', { name: 'CD de magia Mago 13' }))
    expect(screen.getByRole('dialog', { name: 'CD de magia — Mago' })).toBeInTheDocument()
  })

  it('sem violações do axe', async () => {
    openKrusk()
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'poisoned'))
    usePlayStore.getState().run((st, sh) => activateToggle(st, sh, 'spell:bless', { now: 1 }))
    render(<PlayScreen />)
    openPlayTab('Testes')
    expect(await axeViolations(screen.getByRole('tabpanel'))).toEqual([])
  })
})
