import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, within, act } from '@testing-library/react'
import { PlayScreen } from '../../PlayScreen'
import { usePlayStore } from '../../../stores/playStore'
import { addCondition } from '@rpg/rules/systems/dnd5e/utils/playState'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { axeViolations } from '../../../../../test/axe'
import { openDraft, openPlayTab, resetPlay, getShownByTestId } from '../../__tests__/openPlay'

// Os dados do app saem sempre na face escolhida pelo teste (o d20 natural do crítico).
const dice = vi.hoisted(() => ({ face: 10 }))
vi.mock('@rpg/rules/core/dice/rng', async importOriginal => {
  const mod = await importOriginal<typeof import('@rpg/rules/core/dice/rng')>()
  return { ...mod, cryptoRoller: (sides: number) => Math.min(dice.face, sides) }
})

beforeEach(() => {
  resetPlay()
  dice.face = 10
})
afterEach(() => cleanup())

/** Krusk com um Machado Grande: FOR +3, proficiência +2, 1d12 + 3 cortante. */
function openWithGreataxe() {
  const draft = structuredClone(COMPLETE_DRAFT)
  draft.equipment.purchasedItems = [{ itemId: 'greataxe', quantity: 1, source: 'purchased' }]
  openDraft(draft)
  render(<PlayScreen />)
  openPlayTab('Ações')
}

const AXE = 'Machado Grande +5 · 1d12 + 3 cortante'
const RAGE_NOTE = '+2 de dano em fúria, sem armadura pesada (Dano de Fúria)'
const line = (key: string) => screen.getByTestId(`attack-${key}`)

describe('AttackLines — uma linha por ataque, dentro de Atacar', () => {
  it('o nome, o bônus e o dano numa linha só; a sublinha leva as propriedades', async () => {
    openWithGreataxe()
    const axe = within(line('greataxe')).getByRole('button', { name: AXE })
    expect(axe).toHaveAccessibleDescription('pesada, duas mãos')
    expect(within(line('unarmed')).getByRole('button', { name: 'Golpe desarmado +5 · 4 concussão' })).toBeInTheDocument()
    expect(within(line('greataxe')).getByRole('button', { name: 'Favorito: Machado Grande' })).toHaveAttribute('aria-pressed', 'false')
    expect(await axeViolations(screen.getByTestId('action-attack'))).toEqual([])
  })

  it('o toque abre a receita do ataque, que leva ao dano', () => {
    openWithGreataxe()
    fireEvent.click(screen.getByRole('button', { name: AXE }))
    const sheet = screen.getByRole('dialog', { name: 'Machado Grande — ataque' })
    expect(getShownByTestId('recipe-formula', sheet)).toHaveTextContent('1d20 + 5')
    fireEvent.click(within(sheet).getByRole('button', { name: 'Dano: 1d12 + 3 cortante' }))
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Machado Grande — dano')
    expect(getShownByTestId('recipe-formula')).toHaveTextContent('1d12 + 3 cortante')
  })

  it('o dano é um passo da folha do ataque: o "←" volta ao ataque com a mesa marcada e o foco no "Dano"', () => {
    openWithGreataxe()
    fireEvent.click(screen.getByRole('button', { name: AXE }))
    const sheet = screen.getByRole('dialog', { name: 'Machado Grande — ataque' })
    const table = within(sheet).getByRole('radiogroup', { name: 'Vantagem ou desvantagem da mesa' })
    fireEvent.click(within(table).getByRole('radio', { name: 'Vantagem' }))
    const damage = within(sheet).getByRole('button', { name: 'Dano: 1d12 + 3 cortante' })
    damage.focus()
    fireEvent.click(damage)
    expect(screen.getAllByRole('dialog')).toEqual([sheet])
    expect(sheet).toHaveAccessibleName('Machado Grande — dano')

    fireEvent.click(within(sheet).getByRole('button', { name: 'Voltar ao ataque' }))
    expect(sheet).toHaveAccessibleName('Machado Grande — ataque')
    expect(within(table).getByRole('radio', { name: 'Vantagem' })).toBeChecked()
    expect(damage).toHaveFocus()
  })

  it('Caído: a marca "desvantagem" ao lado do bônus e o motivo na sublinha', () => {
    openWithGreataxe()
    act(() => { usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'prone')) })
    const axe = within(line('greataxe')).getByRole('button', { name: 'Machado Grande +5 desvantagem · 1d12 + 3 cortante' })
    expect(axe).toHaveAccessibleDescription('Desvantagem: Caído · pesada, duas mãos')
  })

  it('a folha do ataque leva ao dano do crítico, que pode voltar ao normal', () => {
    openWithGreataxe()
    fireEvent.click(screen.getByRole('button', { name: AXE }))
    expect(getShownByTestId('recipe-formula')).toHaveTextContent('1d20 + 5')
    fireEvent.click(screen.getByRole('button', { name: 'Dano do crítico' }))
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Machado Grande — dano')
    expect(getShownByTestId('recipe-formula')).toHaveTextContent('2d12 + 3 cortante')
    // Meio-orc: os Ataques Selvagens só como nota do crítico.
    expect(screen.getByTestId('crit-note')).toHaveTextContent('Ataques Selvagens: no acerto crítico com esta arma corpo a corpo, role mais 1d12 (o dado da arma neste ataque)')
    const notCrit = screen.getByRole('button', { name: 'Não foi crítico' })
    notCrit.focus()
    fireEvent.click(notCrit)
    expect(getShownByTestId('recipe-formula')).toHaveTextContent('1d12 + 3 cortante')
    expect(screen.queryByTestId('crit-note')).toBeNull()
    // O botão sumiu com a caixa do crítico: o foco vai à fórmula, o título da folha.
    expect(getShownByTestId('recipe-formula')).toHaveFocus()
  })

  it('Dano de Fúria: nota na linha do machado e na receita do dano, fora da fórmula', () => {
    openWithGreataxe()
    expect(within(line('greataxe')).getByText(RAGE_NOTE)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: AXE }))
    fireEvent.click(screen.getByRole('button', { name: 'Dano: 1d12 + 3 cortante' }))
    const sheet = screen.getByRole('dialog')
    expect(getShownByTestId('recipe-formula', sheet)).toHaveTextContent('1d12 + 3 cortante')
    expect(sheet).toHaveTextContent(RAGE_NOTE)
  })

  // p. 197 pelo inglês (decisão do dono, 2026-10-29): o golpe desarmado não é arma, mas é ataque
  // corpo a corpo com arma — o Dano de Fúria vale nele.
  it('Dano de Fúria também na linha do golpe desarmado e na receita do dano dele', () => {
    openWithGreataxe()
    expect(within(line('unarmed')).getByText(RAGE_NOTE)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Golpe desarmado +5 · 4 concussão' }))
    fireEvent.click(screen.getByRole('button', { name: 'Dano: 4 concussão' }))
    const sheet = screen.getByRole('dialog')
    expect(getShownByTestId('recipe-formula', sheet)).toHaveTextContent('4 concussão')
    expect(sheet).toHaveTextContent(RAGE_NOTE)
  })

  it('o rodapé lê a margem de crítico: 20 natural sem o Campeão', () => {
    openWithGreataxe()
    expect(screen.getByText(/20 natural: crítico, os dados de dano dobram\./)).toBeInTheDocument()
  })

  // A margem do Campeão vale nas armas e no golpe desarmado (decisão de 2026-10-29): o rodapé não
  // diz mais "nas armas".
  it('o rodapé do Campeão 3: 19 ou 20 em todos os ataques da aba', () => {
    const draft = structuredClone(COMPLETE_DRAFT)
    draft.class = 'fighter'
    draft.level = 3
    draft.classChoices.subclass = 'champion'
    openDraft(draft)
    render(<PlayScreen />)
    openPlayTab('Ações')
    expect(screen.getByText(/^Toque no ataque.*19 ou 20 natural é crítico se acertar \(só o 20 acerta sempre\)/)).toBeInTheDocument()
    expect(screen.queryByText(/Nas armas/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /^Golpe desarmado / }))
    expect(within(screen.getByRole('dialog')).getByText(/19 ou 20 natural: crítico se acertar \(Crítico Aprimorado\)/)).toBeInTheDocument()
  })

  it('com os dados do app, 20 natural no ataque abre o dano já dobrado', () => {
    usePlayStore.getState().setAppDice(true)
    openWithGreataxe()
    fireEvent.click(screen.getByRole('button', { name: AXE }))
    dice.face = 20
    fireEvent.click(screen.getByRole('button', { name: 'Rolar' }))
    expect(screen.getByText('20 natural!')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^Dano do crítico: 2d12 \+ 3 cortante$/ }))
    dice.face = 5
    fireEvent.click(screen.getByRole('button', { name: 'Rolar' }))
    // 2 × 5 + 3.
    expect(getShownByTestId('roll-total')).toHaveTextContent('13')
    const rolls = usePlayStore.getState().state!.rolls
    expect(rolls.map(r => r.label)).toEqual(['Machado Grande — ataque', 'Machado Grande — dano (crítico)'])
  })

  it('com os dados do app, 1 natural no ataque erra automaticamente e não oferece o dano', () => {
    usePlayStore.getState().setAppDice(true)
    openWithGreataxe()
    fireEvent.click(screen.getByRole('button', { name: AXE }))
    expect(screen.getByText('Acertou? Role o dano')).toBeInTheDocument()
    dice.face = 1
    fireEvent.click(screen.getByRole('button', { name: 'Rolar' }))
    expect(screen.getByText('1 natural: erra automaticamente (pág. 196).')).toBeInTheDocument()
    expect(screen.queryByText('Acertou? Role o dano')).toBeNull()
    expect(within(screen.getByRole('dialog')).queryByRole('button', { name: /^Dano/ })).toBeNull()
    // Rolar de novo (outra jogada) traz o dano de volta.
    dice.face = 12
    fireEvent.click(screen.getByRole('button', { name: 'Rolar' }))
    expect(screen.getByText('Acertou? Role o dano')).toBeInTheDocument()
  })
})
