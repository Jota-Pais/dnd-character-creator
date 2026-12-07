import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { usePlayStore } from '../../../stores/playStore'
import { usePlayView } from '../../usePlayView'
import { ConditionsSheet } from '../ConditionsSheet'
import { openKrusk, resetPlay } from '../../__tests__/openPlay'
import { axeViolations } from '../../../../../test/axe'

beforeEach(resetPlay)
afterEach(() => cleanup())

/** A folha como a casca do jogo a abriria: com a visão da ficha aberta. */
function Harness({ onClose }: { onClose: () => void }) {
  const view = usePlayView()
  return view ? <ConditionsSheet view={view} onClose={onClose} /> : null
}

describe('ConditionsSheet — as condições numa folha', () => {
  it('liga e desliga como a seção, numa coluna, e fecha no "Fechar"', () => {
    openKrusk()
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    const sheet = screen.getByRole('dialog', { name: 'Condições' })
    expect(within(sheet).getAllByRole('switch')).toHaveLength(14)

    fireEvent.click(within(sheet).getByRole('switch', { name: 'Caído' }))
    expect(usePlayStore.getState().state!.conditions).toEqual(['prone'])
    expect(within(sheet).getByRole('button', { name: 'Levantar' })).toBeInTheDocument()
    expect(within(sheet).getByLabelText('Duração de Caído (opcional)')).toBeInTheDocument()

    fireEvent.click(within(sheet).getByRole('button', { name: 'Fechar' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('passa no axe, com uma condição ligada, uma derivada e a regra aberta', async () => {
    openKrusk()
    render(<Harness onClose={() => {}} />)
    const sheet = screen.getByRole('dialog', { name: 'Condições' })
    fireEvent.click(within(sheet).getByRole('switch', { name: 'Paralisado' }))
    fireEvent.click(within(sheet).getByRole('button', { name: 'Regra de Paralisado' }))
    expect(within(sheet).getByTestId('condition-incapacitated')).toHaveTextContent('por causa de Paralisado')
    expect(await axeViolations(sheet)).toEqual([])
  })
})
