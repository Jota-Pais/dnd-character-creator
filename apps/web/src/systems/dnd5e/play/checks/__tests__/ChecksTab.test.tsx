import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { PlayScreen } from '../../PlayScreen'
import { usePlayStore } from '../../../stores/playStore'
import { activateToggle, addCondition } from '@rpg/rules/systems/dnd5e/utils/playState'
import { openKrusk, openPlayTab, resetPlay } from '../../__tests__/openPlay'

beforeEach(resetPlay)
afterEach(() => cleanup())

describe('ChecksTab', () => {
  it('mostra atributos, TR e perícias com o número da ficha; tocar abre a receita', () => {
    openKrusk()
    render(<PlayScreen />)
    openPlayTab('Testes')
    openPlayTab('Testes')
    // Meio-orc: FOR 15 + 2 = 17 (+3); Atletismo com proficiência: +5.
    const athletics = screen.getByRole('button', { name: /^Atletismo: 1d20 \+ 5$/ })
    fireEvent.click(athletics)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByTestId('recipe-formula')).toHaveTextContent('1d20 + 5')
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))

    expect(screen.getByRole('button', { name: /^Teste de Força: 1d20 \+ 3$/ })).toBeInTheDocument()
    // Bárbaro: TR de FOR e CON com proficiência.
    expect(screen.getByRole('button', { name: /^TR de Constituição: 1d20 \+ 4$/ })).toBeInTheDocument()
    expect(screen.queryByText('Lembretes')).toBeNull()
  })

  it('condição ativa: o modo entra no número e a linha condicional vira lembrete', () => {
    openKrusk()
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'poisoned'))
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'frightened'))
    render(<PlayScreen />)
    openPlayTab('Testes')
    openPlayTab('Testes')
    expect(screen.getByRole('button', { name: /^Furtividade: 1d20 \+ 2, com desvantagem \(Envenenado\)$/ })).toBeInTheDocument()
    expect(screen.getByText('Lembretes')).toBeInTheDocument()
    expect(screen.getByText(/fonte do seu medo/)).toBeInTheDocument()
  })

  // O número da aba é o modificador; o dado a mais da Bênção (e o a menos da Perdição) também se
  // rola, e aparece ao lado dele. Na letra do texto: no Cinzel, o "1d4" virava "ID4".
  it('a Bênção põe o "+1d4" ao lado do número, e a Perdição o "−1d4"', () => {
    openKrusk()
    usePlayStore.getState().run((st, sh) => activateToggle(st, sh, 'spell:bless', { now: 1 }))
    render(<PlayScreen />)
    openPlayTab('Testes')
    openPlayTab('Testes')
    const save = screen.getByRole('button', { name: /^TR de Força: 1d20 \+ \d+ \+ 1d4/ })
    const bless = within(save).getByTitle('Bênção')
    expect(bless).toHaveTextContent(/^\+1d4/)
    expect(bless).toHaveClass('font-body')
    // A perícia não leva o dado: a Bênção é de ataque e TR.
    expect(within(screen.getByRole('button', { name: /^Atletismo:/ })).queryByTitle('Bênção')).toBeNull()
    cleanup()

    usePlayStore.getState().run((st, sh) => activateToggle(st, sh, 'spell:bane', { now: 2 }))
    render(<PlayScreen />)
    openPlayTab('Testes')
    openPlayTab('Testes')
    const both = screen.getByRole('button', { name: /^TR de Força:/ })
    expect(within(both).getByTitle('Perdição')).toHaveTextContent(/^−1d4/)
    expect(within(both).getByTitle('Bênção')).toHaveTextContent(/^\+1d4/)
  })

  it('paralisado: falha automática no TR de Destreza', () => {
    openKrusk()
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'paralyzed'))
    render(<PlayScreen />)
    openPlayTab('Testes')
    openPlayTab('Testes')
    expect(screen.getByRole('button', { name: /^TR de Destreza: .*falha automática/ })).toBeInTheDocument()
  })
})
